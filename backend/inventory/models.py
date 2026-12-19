
from django.db import models


# ==============================
# ASSET MODEL
# ==============================

class Asset(models.Model):

    name = models.CharField(max_length=100, unique=True)

    category = models.CharField(max_length=100)

    quantity = models.PositiveIntegerField()

    def __str__(self):
        return self.name


# ==============================
# PURCHASE MODEL
# ==============================

class Purchase(models.Model):

    asset = models.ForeignKey(
        Asset,
        on_delete=models.PROTECT
    )

    quantity = models.PositiveIntegerField()

    supplier = models.CharField(max_length=150)

    purchase_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.asset.name


# ==============================
# OFFICE ASSET ASSIGNMENT MODEL
# ==============================

class Assignment(models.Model):

    asset = models.ForeignKey(
        Asset,
        on_delete=models.PROTECT
    )

    employee_name = models.CharField(max_length=150)

    department = models.CharField(max_length=100)

    quantity = models.PositiveIntegerField()

    assignment_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.asset.name} - {self.employee_name}"
