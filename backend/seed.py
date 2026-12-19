from inventory.models import Asset
for name,category,quantity in [('Laptop','Electronics',20),('Monitor','Electronics',15),('Office Chair','Furniture',30),('Notebook','Stationery',100)]:
    Asset.objects.get_or_create(name=name,defaults={'category':category,'quantity':quantity})
