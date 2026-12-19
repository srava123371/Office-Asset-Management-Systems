
import os
from pathlib import Path


# ==============================
# BASE CONFIGURATION
# ==============================

BASE_DIR = Path(__file__).resolve().parent

SECRET_KEY = os.getenv(
    'SECRET_KEY',
    'local-demo-only-not-for-production'
)

DEBUG = True

ALLOWED_HOSTS = [
    'localhost',
    '127.0.0.1'
]

ROOT_URLCONF = 'urls'


# ==============================
# INSTALLED APPLICATIONS
# ==============================

INSTALLED_APPS = [

    # Django applications
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third-party applications
    'rest_framework',
    'corsheaders',

    # Project applications
    'inventory',

]


# ==============================
# MIDDLEWARE
# ==============================

MIDDLEWARE = [

    'django.middleware.security.SecurityMiddleware',

    'corsheaders.middleware.CorsMiddleware',

    'django.contrib.sessions.middleware.SessionMiddleware',

    'django.middleware.common.CommonMiddleware',

    'django.middleware.csrf.CsrfViewMiddleware',

    'django.contrib.auth.middleware.AuthenticationMiddleware',

    'django.contrib.messages.middleware.MessageMiddleware',

    'django.middleware.clickjacking.XFrameOptionsMiddleware',

]


# ==============================
# TEMPLATES
# ==============================

TEMPLATES = [

    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',

        'DIRS': [],

        'APP_DIRS': True,

        'OPTIONS': {

            'context_processors': [

                'django.template.context_processors.request',

                'django.contrib.auth.context_processors.auth',

                'django.contrib.messages.context_processors.messages',

            ],

        },

    },

]


# ==============================
# DATABASE
# ==============================

DATABASES = {

    'default': {

        'ENGINE': 'django.db.backends.sqlite3',

        'NAME': BASE_DIR / 'db.sqlite3',

    }

}


# ==============================
# REACT CORS CONFIGURATION
# ==============================

CORS_ALLOWED_ORIGINS = [

    'http://localhost:5173',

    'http://127.0.0.1:5173',

]


# ==============================
# REST API AND JWT AUTHENTICATION
# ==============================

REST_FRAMEWORK = {

    'DEFAULT_AUTHENTICATION_CLASSES': [

        'rest_framework_simplejwt.authentication.JWTAuthentication',

    ],

    'DEFAULT_PERMISSION_CLASSES': [

        'rest_framework.permissions.IsAuthenticated',

    ],

}


# ==============================
# LANGUAGE AND TIME ZONE
# ==============================

LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_TZ = True


# ==============================
# STATIC FILES
# ==============================

STATIC_URL = '/static/'

STATIC_ROOT = BASE_DIR / 'staticfiles'


# ==============================
# DEFAULT PRIMARY KEY
# ==============================

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
# ==============================
# RENDER PRODUCTION CONFIGURATION
# ==============================

import dj_database_url

WSGI_APPLICATION = "wsgi.application"

if os.getenv("DJANGO_ENV") == "production":

    DEBUG = False

    SECRET_KEY = os.environ["SECRET_KEY"]

    ALLOWED_HOSTS = [
        os.environ["RENDER_EXTERNAL_HOSTNAME"]
    ]

    DATABASES["default"] = dj_database_url.parse(
        os.environ["DATABASE_URL"],
        conn_max_age=60
    )

    FRONTEND_URL = os.getenv("FRONTEND_URL", "").rstrip("/")

    CORS_ALLOWED_ORIGINS = (
        [FRONTEND_URL] if FRONTEND_URL else []
    )

    MIDDLEWARE.insert(
        1,
        "whitenoise.middleware.WhiteNoiseMiddleware"
    )

    SECURE_PROXY_SSL_HEADER = (
        "HTTP_X_FORWARDED_PROTO",
        "https"
    )

    SESSION_COOKIE_SECURE = True

    CSRF_COOKIE_SECURE = True
