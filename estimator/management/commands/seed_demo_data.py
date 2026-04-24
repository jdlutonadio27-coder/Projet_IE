from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from estimator.models import Category, CostItem, Estimate, EstimateLine


class Command(BaseCommand):
    help = "Injecte un jeu de donnees de demonstration pour l'estimateur BTP."

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Creation des donnees de demonstration...")

        demo_dataset = {
            "Gros oeuvre": [
                {
                    "name": "Ciment CPJ 35",
                    "unit": "sac",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("78.00"),
                    "supplier": "Betonex",
                    "region": "Casablanca",
                },
                {
                    "name": "Fer a beton HA10",
                    "unit": "kg",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("8.90"),
                    "supplier": "Steel Maroc",
                    "region": "Casablanca",
                },
                {
                    "name": "Beton arme dose 350 kg",
                    "unit": "m3",
                    "item_type": CostItem.SERVICE,
                    "unit_price": Decimal("980.00"),
                    "supplier": "Betonex",
                    "region": "Casablanca",
                },
                {
                    "name": "Coffrage traditionnel",
                    "unit": "m2",
                    "item_type": CostItem.LABOR,
                    "unit_price": Decimal("145.00"),
                    "supplier": "Equipe chantier A",
                    "region": "Casablanca",
                },
            ],
            "Second oeuvre": [
                {
                    "name": "Brique creuse 12 trous",
                    "unit": "unite",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("3.80"),
                    "supplier": "Briqueterie Atlas",
                    "region": "Mohammedia",
                },
                {
                    "name": "Enduit interieur projete",
                    "unit": "m2",
                    "item_type": CostItem.SERVICE,
                    "unit_price": Decimal("72.00"),
                    "supplier": "Finition Plus",
                    "region": "Casablanca",
                },
                {
                    "name": "Carrelage gre cerame",
                    "unit": "m2",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("135.00"),
                    "supplier": "Ceramica",
                    "region": "Casablanca",
                },
                {
                    "name": "Pose carrelage",
                    "unit": "m2",
                    "item_type": CostItem.LABOR,
                    "unit_price": Decimal("65.00"),
                    "supplier": "Equipe finition",
                    "region": "Casablanca",
                },
            ],
            "Electricite": [
                {
                    "name": "Gaine ICTA 20 mm",
                    "unit": "ml",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("4.20"),
                    "supplier": "Electro Sud",
                    "region": "Casablanca",
                },
                {
                    "name": "Cable electrique 3G2.5",
                    "unit": "ml",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("12.50"),
                    "supplier": "Electro Sud",
                    "region": "Casablanca",
                },
                {
                    "name": "Pose circuit prises",
                    "unit": "point",
                    "item_type": CostItem.LABOR,
                    "unit_price": Decimal("95.00"),
                    "supplier": "Electricien Hassan",
                    "region": "Casablanca",
                },
            ],
            "Plomberie": [
                {
                    "name": "Tube PPR PN20",
                    "unit": "ml",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("16.00"),
                    "supplier": "Hydro Pro",
                    "region": "Casablanca",
                },
                {
                    "name": "Appareil sanitaire standard",
                    "unit": "unite",
                    "item_type": CostItem.MATERIAL,
                    "unit_price": Decimal("850.00"),
                    "supplier": "Hydro Pro",
                    "region": "Casablanca",
                },
                {
                    "name": "Pose plomberie sanitaire",
                    "unit": "point",
                    "item_type": CostItem.LABOR,
                    "unit_price": Decimal("120.00"),
                    "supplier": "Plombier Yassine",
                    "region": "Casablanca",
                },
            ],
        }

        created_categories = {}
        created_items = {}

        for category_name, items in demo_dataset.items():
            category, _ = Category.objects.get_or_create(name=category_name)
            if not category.description:
                category.description = f"Base de prix pour {category_name.lower()}."
                category.save(update_fields=["description"])
            created_categories[category_name] = category

            for item in items:
                cost_item, _ = CostItem.objects.update_or_create(
                    name=item["name"],
                    category=category,
                    defaults=item,
                )
                created_items[item["name"]] = cost_item

        estimates_data = [
            {
                "title": "Villa R+1 - Gros oeuvre",
                "client_name": "M. Benali",
                "project_location": "Bouskoura",
                "surface_area": Decimal("240.00"),
                "status": Estimate.REVIEW,
                "notes": "Estimation preliminaire pour gros oeuvre et structure.",
                "lines": [
                    ("Beton arme dose 350 kg", Decimal("32.00")),
                    ("Fer a beton HA10", Decimal("4200.00")),
                    ("Ciment CPJ 35", Decimal("260.00")),
                    ("Coffrage traditionnel", Decimal("180.00")),
                ],
            },
            {
                "title": "Immeuble R+2 - Second oeuvre",
                "client_name": "Societe Atlas Habitat",
                "project_location": "Casablanca",
                "surface_area": Decimal("680.00"),
                "status": Estimate.DRAFT,
                "notes": "Version de travail pour finitions et revetements.",
                "lines": [
                    ("Brique creuse 12 trous", Decimal("9500.00")),
                    ("Enduit interieur projete", Decimal("1200.00")),
                    ("Carrelage gre cerame", Decimal("340.00")),
                    ("Pose carrelage", Decimal("340.00")),
                ],
            },
            {
                "title": "Renovation appartement - Lots techniques",
                "client_name": "Mme Lahlou",
                "project_location": "Rabat",
                "surface_area": Decimal("110.00"),
                "status": Estimate.VALIDATED,
                "notes": "Renovation complete des reseaux eau et electricite.",
                "lines": [
                    ("Gaine ICTA 20 mm", Decimal("180.00")),
                    ("Cable electrique 3G2.5", Decimal("220.00")),
                    ("Pose circuit prises", Decimal("18.00")),
                    ("Tube PPR PN20", Decimal("95.00")),
                    ("Appareil sanitaire standard", Decimal("3.00")),
                    ("Pose plomberie sanitaire", Decimal("8.00")),
                ],
            },
        ]

        for estimate_data in estimates_data:
            lines = estimate_data.pop("lines")
            estimate, _ = Estimate.objects.update_or_create(
                title=estimate_data["title"],
                defaults=estimate_data,
            )
            estimate.lines.all().delete()

            for item_name, quantity in lines:
                cost_item = created_items[item_name]
                EstimateLine.objects.create(
                    estimate=estimate,
                    cost_item=cost_item,
                    description=cost_item.name,
                    quantity=quantity,
                    unit_price_snapshot=cost_item.unit_price,
                )

        self.stdout.write(self.style.SUCCESS("Donnees de demonstration creees avec succes."))
