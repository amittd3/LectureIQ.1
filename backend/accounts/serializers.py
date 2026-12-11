
from rest_framework import serializers
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "email",
            "role",
            "institution",
            "department",
            "phone_number",
        ]
        read_only_fields = ["id", "role"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        style={"input_type": "password"},
    )
    roll_number = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        max_length=120,
    )
    role = serializers.ChoiceField(choices=["teacher", "student"], required=False, default="teacher")

    class Meta:
        model = User
        fields = [
            "full_name",
            "email",
            "institution",
            "department",
            "phone_number",
            "role",
            "roll_number",
            "password",
            "password_confirm",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({
                "password_confirm": "Passwords do not match."
            })

        attrs["email"] = attrs["email"].strip().lower()
        role = attrs.get("role", "teacher")
        roll_number = attrs.get("roll_number", "").strip()

        if role == "student" and not roll_number:
            raise serializers.ValidationError({
                "roll_number": "Roll number is required for student registration."
            })

        attrs["roll_number"] = roll_number
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        validated_data.pop("roll_number", None)
        password = validated_data.pop("password")
        role = validated_data.pop("role", "teacher")

        return User.objects.create_user(
            password=password,
            role=role,
            **validated_data,
        )
