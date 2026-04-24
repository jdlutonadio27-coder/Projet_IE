from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Categorie"
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name


class CostItem(models.Model):
    MATERIAL = "material"
    LABOR = "labor"
    EQUIPMENT = "equipment"
    SERVICE = "service"

    ITEM_TYPE_CHOICES = [
        (MATERIAL, "Materiau"),
        (LABOR, "Main d'oeuvre"),
        (EQUIPMENT, "Equipement"),
        (SERVICE, "Service"),
    ]

    unit = models.CharField(max_length=30, help_text="Ex: m2, m3, ml, unite, heure")
    name = models.CharField(max_length=160)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="items")
    item_type = models.CharField(max_length=20, choices=ITEM_TYPE_CHOICES)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    supplier = models.CharField(max_length=160, blank=True)
    region = models.CharField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Poste de cout"
        verbose_name_plural = "Postes de cout"

    def __str__(self):
        return f"{self.name} ({self.unit})"


class Estimate(models.Model):
    DRAFT = "draft"
    REVIEW = "review"
    VALIDATED = "validated"

    STATUS_CHOICES = [
        (DRAFT, "Brouillon"),
        (REVIEW, "En revision"),
        (VALIDATED, "Validee"),
    ]

    title = models.CharField(max_length=180)
    client_name = models.CharField(max_length=160)
    project_location = models.CharField(max_length=160, blank=True)
    surface_area = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=DRAFT)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Estimation"
        verbose_name_plural = "Estimations"

    def __str__(self):
        return self.title

    @property
    def total_amount(self):
        return sum(line.total_price for line in self.lines.all())


class EstimateLine(models.Model):
    estimate = models.ForeignKey(Estimate, on_delete=models.CASCADE, related_name="lines")
    cost_item = models.ForeignKey(CostItem, on_delete=models.PROTECT, related_name="estimate_lines")
    description = models.CharField(max_length=200, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=1)
    unit_price_snapshot = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    class Meta:
        verbose_name = "Ligne d'estimation"
        verbose_name_plural = "Lignes d'estimation"

    def __str__(self):
        return f"{self.estimate} - {self.cost_item}"

    def save(self, *args, **kwargs):
        if self.unit_price_snapshot in (None, ""):
            self.unit_price_snapshot = self.cost_item.unit_price
        super().save(*args, **kwargs)

    @property
    def total_price(self):
        return self.quantity * (self.unit_price_snapshot or 0)
