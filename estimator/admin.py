from django.contrib import admin

from .models import Category, CostItem, Estimate, EstimateLine


class EstimateLineInline(admin.TabularInline):
    model = EstimateLine
    extra = 1
    autocomplete_fields = ["cost_item"]
    fields = ("cost_item", "description", "quantity", "unit_price_snapshot")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "description")
    search_fields = ("name",)


@admin.register(CostItem)
class CostItemAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "item_type", "unit", "unit_price", "region", "is_active", "updated_at")
    list_filter = ("item_type", "category", "is_active", "region")
    search_fields = ("name", "supplier", "region")
    list_editable = ("unit_price", "is_active")


@admin.register(Estimate)
class EstimateAdmin(admin.ModelAdmin):
    list_display = ("title", "client_name", "project_location", "status", "created_at", "display_total_amount")
    list_filter = ("status", "project_location", "created_at")
    search_fields = ("title", "client_name", "project_location")
    inlines = [EstimateLineInline]

    def display_total_amount(self, obj):
        return f"{obj.total_amount:.2f}"

    display_total_amount.short_description = "Total"


@admin.register(EstimateLine)
class EstimateLineAdmin(admin.ModelAdmin):
    list_display = ("estimate", "cost_item", "quantity", "unit_price_snapshot", "display_total_price")
    list_filter = ("estimate",)
    search_fields = ("estimate__title", "cost_item__name")
    autocomplete_fields = ("estimate", "cost_item")

    def display_total_price(self, obj):
        return f"{obj.total_price:.2f}"

    display_total_price.short_description = "Montant"
