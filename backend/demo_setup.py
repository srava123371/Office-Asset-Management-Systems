import os
from django.contrib.auth.models import User
from django.db import transaction
from inventory.models import Asset


with transaction.atomic():

    # ==============================
    # CREATE ADMIN ACCOUNT
    # ==============================

    admin, created = User.objects.get_or_create(
        username="sravani"
    )

    admin.is_active = True
    admin.is_staff = True
    admin.is_superuser = False

    admin_password = os.environ["DEMO_ADMIN_PASSWORD"]

    if created or not admin.check_password(admin_password):
        admin.set_password(admin_password)

    admin.save()

    print("Admin account configured successfully")


    # ==============================
    # CREATE VIEWER ACCOUNT
    # ==============================

    viewer, created = User.objects.get_or_create(
        username="viewer"
    )

    viewer.is_active = True
    viewer.is_staff = False
    viewer.is_superuser = False

    viewer_password = os.environ["DEMO_VIEWER_PASSWORD"]

    if created or not viewer.check_password(viewer_password):
        viewer.set_password(viewer_password)

    viewer.save()

    print("Viewer account configured successfully")


    # ==============================
    # CREATE SAMPLE OFFICE ASSETS
    # ==============================

    assets = [
        ("Monitor", "Electronics", 33),
        ("Office Chair", "Furniture", 30),
        ("Notebook", "Stationery", 100),
        ("Printer", "Electronics", 15),
        ("Keyboard", "Electronics", 5),
        ("Mouse", "Electronics", 5),
    ]

    if not Asset.objects.exists():

        for name, category, quantity in assets:

            Asset.objects.create(
                name=name,
                category=category,
                quantity=quantity
            )

            print(f"Asset created: {name}")

    else:

        print("Assets already exist")


print("===================================")
print("Demo setup completed successfully")
print("Admin username: sravani")
print("Viewer username: viewer")
print("===================================")