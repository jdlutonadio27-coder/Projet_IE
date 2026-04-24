import json
from decimal import Decimal, InvalidOperation

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods

from .models import Category, CostItem, Estimate


User = get_user_model()


def serialize_user(user):
    full_name = user.get_full_name().strip() or user.username
    return {
        "id": user.id,
        "username": user.username,
        "full_name": full_name,
        "role": "admin" if user.is_staff else "user",
        "status": "Actif" if user.is_active else "Inactif",
    }


def serialize_material(item):
    return {
        "id": item.id,
        "name": item.name,
        "category": item.category.name,
        "price": str(item.unit_price),
        "unit": item.unit,
        "item_type": item.item_type,
        "region": item.region,
    }


@ensure_csrf_cookie
def home(request):
    latest_estimates = list(
        Estimate.objects.all()[:5].values(
            "title",
            "client_name",
            "project_location",
            "status",
        )
    )
    catalog_preview = list(
        CostItem.objects.select_related("category")
        .all()[:8]
        .values("name", "unit", "item_type", "unit_price", "region", "category__name")
    )

    context = {
        "cost_item_count": CostItem.objects.count(),
        "estimate_count": Estimate.objects.count(),
        "latest_estimates": latest_estimates,
        "catalog_preview": catalog_preview,
    }
    return render(request, "estimator/react_app.html", context)


@require_GET
def session_me(request):
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False})
    return JsonResponse(
        {
            "authenticated": True,
            "user": serialize_user(request.user),
        }
    )


@require_http_methods(["POST"])
def session_login(request):
    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Payload invalide."}, status=400)

    username = (payload.get("username") or "").strip()
    password = payload.get("password") or ""
    user = authenticate(request, username=username, password=password)
    if not user:
        return JsonResponse({"error": "Identifiants invalides."}, status=400)

    login(request, user)
    return JsonResponse({"user": serialize_user(user)})


@require_http_methods(["POST"])
def session_logout(request):
    logout(request)
    return JsonResponse({"success": True})


@require_http_methods(["POST"])
def register_user(request):
    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Payload invalide."}, status=400)

    username = (payload.get("username") or "").strip()
    password = payload.get("password") or ""
    full_name = (payload.get("full_name") or "").strip()

    if not username or not password:
        return JsonResponse({"error": "Nom d'utilisateur et mot de passe requis."}, status=400)
    if User.objects.filter(username=username).exists():
        return JsonResponse({"error": "Ce nom d'utilisateur existe deja."}, status=400)

    first_name = full_name
    last_name = ""
    if " " in full_name:
        first_name, last_name = full_name.split(" ", 1)

    user = User.objects.create_user(
        username=username,
        password=password,
        first_name=first_name,
        last_name=last_name,
    )
    return JsonResponse({"user": serialize_user(user)}, status=201)


@require_http_methods(["GET", "POST"])
def admin_users(request):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({"error": "Acces refuse."}, status=403)

    if request.method == "GET":
        users = [serialize_user(user) for user in User.objects.order_by("username")]
        return JsonResponse({"users": users})

    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Payload invalide."}, status=400)

    username = (payload.get("username") or "").strip()
    password = payload.get("password") or ""
    full_name = (payload.get("full_name") or "").strip()
    role = payload.get("role") or "Utilisateur"

    if not username or not password:
        return JsonResponse({"error": "Nom d'utilisateur et mot de passe requis."}, status=400)
    if User.objects.filter(username=username).exists():
        return JsonResponse({"error": "Ce nom d'utilisateur existe deja."}, status=400)

    first_name = full_name
    last_name = ""
    if " " in full_name:
        first_name, last_name = full_name.split(" ", 1)

    user = User.objects.create_user(
        username=username,
        password=password,
        first_name=first_name,
        last_name=last_name,
        is_staff=(role == "Administrateur"),
    )
    return JsonResponse({"user": serialize_user(user)}, status=201)


@require_http_methods(["DELETE"])
def admin_user_detail(request, user_id):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({"error": "Acces refuse."}, status=403)

    if request.user.id == user_id:
        return JsonResponse({"error": "Vous ne pouvez pas supprimer votre propre compte."}, status=400)

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return JsonResponse({"error": "Utilisateur introuvable."}, status=404)

    user.delete()
    return JsonResponse({"success": True})


@require_http_methods(["GET", "POST"])
def admin_materials(request):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({"error": "Acces refuse."}, status=403)

    if request.method == "GET":
        materials = [
            serialize_material(item)
            for item in CostItem.objects.select_related("category").order_by("name")
        ]
        return JsonResponse({"materials": materials})

    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Payload invalide."}, status=400)

    name = (payload.get("name") or "").strip()
    category_name = (payload.get("category") or "").strip()
    unit = (payload.get("unit") or "").strip() or "unite"
    item_type = (payload.get("item_type") or CostItem.MATERIAL).strip()
    region = (payload.get("region") or "").strip()
    supplier = (payload.get("supplier") or "").strip()
    raw_price = str(payload.get("price") or "").strip().replace(",", ".")

    if not name or not category_name or not raw_price:
        return JsonResponse({"error": "Nom, categorie et prix sont requis."}, status=400)

    try:
        unit_price = Decimal(raw_price)
    except InvalidOperation:
        return JsonResponse({"error": "Prix invalide."}, status=400)

    category, _ = Category.objects.get_or_create(
        name=category_name,
        defaults={"description": f"Categorie creee depuis le portail pour {category_name.lower()}."},
    )
    material = CostItem.objects.create(
        name=name,
        category=category,
        unit=unit,
        item_type=item_type,
        unit_price=unit_price,
        supplier=supplier,
        region=region,
        is_active=True,
    )
    return JsonResponse({"material": serialize_material(material)}, status=201)
