from django.urls import path

from . import views

app_name = "cardgen"

urlpatterns = [
    path("", views.index, name="index"),
    path("api/ascii/", views.api_ascii, name="api_ascii"),
    path("api/ascii/presets/", views.api_ascii_presets, name="api_ascii_presets"),
    path("api/card/defaults/", views.api_card_defaults, name="api_card_defaults"),
    path("api/card/render/svg/", views.api_render_svg, name="api_render_svg"),
    path("api/card/render/png/", views.api_render_png, name="api_render_png"),
]
