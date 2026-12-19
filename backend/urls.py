
from django.contrib import admin
from django.urls import path
from django.db import transaction
from django.db.models import F
from django.db.models.deletion import ProtectedError
from datetime import date

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from inventory.models import Asset, Purchase, Assignment


# ==============================
# CURRENT USER VERIFICATION
# ==============================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user(request):

    return Response({
        'username': request.user.username,
        'is_staff': request.user.is_staff,
        'is_superuser': request.user.is_superuser,
        'role': 'Admin' if request.user.is_staff else 'Viewer'
    })


# ==============================
# VIEW AND ADD ASSETS
# ==============================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def assets(request):

    if request.method == 'POST':

        if not request.user.is_staff:
            return Response(
                {'error': 'Admin required'},
                status=403
            )

        try:
            name = request.data['name'].strip()
            category = request.data['category'].strip()
            quantity = int(request.data['quantity'])

            if (
                not name
                or not category
                or quantity < 0
                or len(name) > 100
                or len(category) > 100
                or Asset.objects.filter(name=name).exists()
            ):
                raise ValueError()

            Asset.objects.create(
                name=name,
                category=category,
                quantity=quantity
            )

        except (KeyError, ValueError, TypeError, AttributeError):

            return Response(
                {'error': 'Invalid or duplicate asset'},
                status=400
            )

    return Response(list(Asset.objects.values()))


# ==============================
# EDIT AND DELETE ASSETS
# ==============================

@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def asset_detail(request, pk):

    if not request.user.is_staff:

        return Response(
            {'error': 'Admin required'},
            status=403
        )

    try:
        asset = Asset.objects.get(pk=pk)

    except Asset.DoesNotExist:

        return Response(
            {'error': 'Asset not found'},
            status=404
        )

    if request.method == 'PUT':

        try:
            name = request.data['name'].strip()
            category = request.data['category'].strip()
            quantity = int(request.data['quantity'])

            if (
                not name
                or not category
                or quantity < 0
                or len(name) > 100
                or len(category) > 100
                or Asset.objects.filter(
                    name=name
                ).exclude(pk=pk).exists()
            ):
                raise ValueError()

            asset.name = name
            asset.category = category
            asset.quantity = quantity

            asset.save()

            return Response({
                'message': 'Asset updated successfully'
            })

        except (KeyError, ValueError, TypeError, AttributeError):

            return Response(
                {'error': 'Invalid asset details'},
                status=400
            )

    if request.method == 'DELETE':

        try:
            asset.delete()

            return Response({
                'message': 'Asset deleted successfully'
            })

        except ProtectedError:

            return Response(
                {
                    'error': 'Cannot delete asset with purchase or assignment history'
                },
                status=400
            )


# ==============================
# PURCHASE MANAGEMENT
# ==============================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def purchases(request):

    if request.method == 'POST':

        if not request.user.is_staff:

            return Response(
                {'error': 'Admin required'},
                status=403
            )

        try:
            asset_id = int(request.data['asset'])
            quantity = int(request.data['quantity'])
            supplier = request.data['supplier'].strip()

            purchase_date = date.fromisoformat(
                request.data['purchase_date']
            )

            if (
                quantity <= 0
                or not supplier
                or len(supplier) > 150
            ):
                raise ValueError()

            with transaction.atomic():

                asset = Asset.objects.get(id=asset_id)

                Purchase.objects.create(
                    asset=asset,
                    quantity=quantity,
                    supplier=supplier,
                    purchase_date=purchase_date
                )

                Asset.objects.filter(id=asset_id).update(
                    quantity=F('quantity') + quantity
                )

        except Asset.DoesNotExist:

            return Response(
                {'error': 'Asset not found'},
                status=404
            )

        except (KeyError, ValueError, TypeError, AttributeError):

            return Response(
                {'error': 'Invalid purchase details'},
                status=400
            )

    return Response(list(
        Purchase.objects.order_by(
            '-purchase_date', '-id'
        ).values(
            'id',
            'asset_id',
            'asset__name',
            'quantity',
            'supplier',
            'purchase_date'
        )
    ))


# ==============================
# OFFICE ASSET ASSIGNMENT
# ==============================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def assignments(request):

    if request.method == 'POST':

        if not request.user.is_staff:

            return Response(
                {'error': 'Admin required'},
                status=403
            )

        try:
            asset_id = int(request.data['asset'])

            employee_name = request.data[
                'employee_name'
            ].strip()

            department = request.data[
                'department'
            ].strip()

            quantity = int(request.data['quantity'])

            assignment_date = date.fromisoformat(
                request.data['assignment_date']
            )

            if (
                not employee_name
                or not department
                or quantity <= 0
                or len(employee_name) > 150
                or len(department) > 100
            ):
                raise ValueError()

            with transaction.atomic():

                updated = Asset.objects.filter(
                    id=asset_id,
                    quantity__gte=quantity
                ).update(
                    quantity=F('quantity') - quantity
                )

                if updated == 0:

                    if not Asset.objects.filter(
                        id=asset_id
                    ).exists():

                        return Response(
                            {'error': 'Asset not found'},
                            status=404
                        )

                    return Response(
                        {'error': 'Insufficient available stock'},
                        status=400
                    )

                Assignment.objects.create(
                    asset_id=asset_id,
                    employee_name=employee_name,
                    department=department,
                    quantity=quantity,
                    assignment_date=assignment_date
                )

        except (KeyError, ValueError, TypeError, AttributeError):

            return Response(
                {'error': 'Invalid assignment details'},
                status=400
            )

    return Response(list(
        Assignment.objects.order_by(
            '-assignment_date', '-id'
        ).values(
            'id',
            'asset_id',
            'asset__name',
            'employee_name',
            'department',
            'quantity',
            'assignment_date'
        )
    ))


# ==============================
# DJANGO ADMIN CUSTOMIZATION
# ==============================

admin.site.site_header = "Office Asset Management System"
admin.site.site_title = "Office Asset Admin"
admin.site.index_title = "Administration Dashboard"


# ==============================
# URL PATTERNS
# ==============================

urlpatterns = [

    path(
        'admin/',
        admin.site.urls
    ),

    path(
        'api/token/',
        TokenObtainPairView.as_view()
    ),

    path(
        'api/me/',
        current_user
    ),

    path(
        'api/assets/',
        assets
    ),

    path(
        'api/assets/<int:pk>/',
        asset_detail
    ),

    path(
        'api/purchases/',
        purchases
    ),

    path(
        'api/assignments/',
        assignments
    ),

]
from django.http import JsonResponse


def home(request):
    return JsonResponse({
        "project": "Office Asset Management System",
        "status": "Backend running successfully"
    })


urlpatterns += [
    path("", home),
]

