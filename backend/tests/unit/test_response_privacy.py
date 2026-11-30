from app.schemas import IdeaPage, IdeaRead, LoginResponse, SignupResponse


def _fields(model: type) -> set[str]:
    return set(model.model_fields)


def test_ac036_the_idea_models_carry_no_author_or_email_data() -> None:
    for model in (IdeaRead, IdeaPage):
        names = _fields(model)
        assert not any(word in name for name in names for word in ("email", "author", "password"))


def test_ac036_no_response_model_carries_password_data() -> None:
    for model in (LoginResponse, SignupResponse):
        assert "password" not in " ".join(_fields(model)).lower()
    assert "password_hash" not in _fields(SignupResponse.model_fields["user"].annotation)
