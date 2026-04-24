from django.urls import path

from .views import (
    admin_materials,
    admin_user_detail,
    admin_users,
    home,
    register_user,
    session_login,
    session_logout,
    session_me,
)

app_name = "estimator"

urlpatterns = [
    path("", home, name="home"),
    path("api/session/me/", session_me, name="session_me"),
    path("api/session/login/", session_login, name="session_login"),
    path("api/session/logout/", session_logout, name="session_logout"),
    path("api/register/", register_user, name="register_user"),
    path("api/admin/users/", admin_users, name="admin_users"),
    path("api/admin/users/<int:user_id>/", admin_user_detail, name="admin_user_detail"),
    path("api/admin/materials/", admin_materials, name="admin_materials"),
]
