from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator, model_validator
from typing import Optional, List, Dict, Any, Literal, Set, Union, Annotated
from datetime import datetime, date, time
import re

TIME_REGEX = r"^([01]\d|2[0-3]):([0-5]\d)$"
DATE_REGEX = r"^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$"

class GeneralAvailabilityRule(BaseModel):
    weekday: Literal["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    from_time: str = Field(..., pattern=TIME_REGEX, description="Start time in HH:MM format.")
    to_time: str = Field(..., pattern=TIME_REGEX, description="End time in HH:MM format.")

    @model_validator(mode='after')
    def check_times(cls, values):
        from_time_str, to_time_str = values.from_time, values.to_time
        if from_time_str and to_time_str:
            try:
                t_from = time.fromisoformat(from_time_str)
                t_to = time.fromisoformat(to_time_str)
                if t_to <= t_from:
                    raise ValueError("to_time must be after from_time for general availability rules.")
            except ValueError as e: 
                raise ValueError(f"Invalid time format: {e}")
        return values
    
    model_config = ConfigDict(from_attributes=True)

class SpecificDateSlot(BaseModel):
    date: str = Field(..., pattern=DATE_REGEX, description="Date in YYYY-MM-DD format.")
    from_time: Optional[str] = Field(None, pattern=TIME_REGEX, description="Start time in HH:MM format (optional).")
    to_time: Optional[str] = Field(None, pattern=TIME_REGEX, description="End time in HH:MM format (optional).")
    slot_type: Literal["available", "unavailable"] = Field(..., description="Whether the slot is for availability or unavailability.")

    @model_validator(mode='after')
    def check_time_consistency(cls, values):
        from_time_str, to_time_str = values.from_time, values.to_time
        if (from_time_str and not to_time_str) or (not from_time_str and to_time_str):
            raise ValueError("Both from_time and to_time must be provided if one is specified for specific date slots.")
        if from_time_str and to_time_str:
            try:
                t_from = time.fromisoformat(from_time_str)
                t_to = time.fromisoformat(to_time_str)
                if t_to <= t_from:
                    raise ValueError("to_time must be after from_time for specific date slots.")
            except ValueError as e:
                raise ValueError(f"Invalid time format: {e}")
        return values

    model_config = ConfigDict(from_attributes=True)

class UserAvailability(BaseModel):
    general_rules: List[GeneralAvailabilityRule] = Field(default_factory=list, description="List of general recurring availability rules.")
    specific_slots: List[SpecificDateSlot] = Field(default_factory=list, description="List of specific date slots for availability/unavailability.")

    model_config = ConfigDict(from_attributes=True)

class LanguageSkill(BaseModel):
    type: Literal["language"] = "language"
    language: str = Field(..., min_length=1, max_length=50, description="Name of the language.")
    proficiencies: List[Literal["speak", "read", "write"]] = Field(default_factory=list, description="Proficiencies held for this language.")

    model_config = ConfigDict(from_attributes=True)

class OtherSkill(BaseModel):
    type: Literal["other"] = "other"
    value: str = Field(..., min_length=1, max_length=200, description="Free-text description of the skill.")

    model_config = ConfigDict(from_attributes=True)

SkillItem = Annotated[Union[LanguageSkill, OtherSkill], Field(discriminator="type")]

class TrainingItem(BaseModel):
    name: str = Field(..., min_length=1, max_length=200, description="Name of the training.")
    completionDate: str = Field(..., pattern=DATE_REGEX, description="Date the training was completed, in YYYY-MM-DD format.")

    model_config = ConfigDict(from_attributes=True)

class UserBase(BaseModel):
    email: EmailStr = Field(..., description="User's email address.")
    firstName: Optional[str] = Field(None, min_length=1, max_length=50, description="User's first name.")
    lastName: Optional[str] = Field(None, min_length=1, max_length=50, description="User's last name.")
    phone: Optional[str] = Field(None, description="User's phone number.")
    emergencyContactDetails: Optional[str] = Field(None, description="Emergency contact details (e.g., name, relation, phone).")
    skills: Optional[List[SkillItem]] = Field(default_factory=list, description="List of user's skills (language or freeform).")
    qualifications: Optional[List[str]] = Field(default_factory=list, description="List of user's qualifications.")
    trainings: Optional[List[TrainingItem]] = Field(default_factory=list, description="List of trainings completed by the user.")
    preferences: Optional[str] = Field(None, description="User's preferences as a string (e.g., free text, or JSON string).")
    profilePictureUrl: Optional[str] = Field(None, description="URL of the user's profile picture.")
    availability: Optional[UserAvailability] = Field(default_factory=UserAvailability, description="User's structured availability information.")
    
class UserCreate(UserBase):
    # This model is typically used for self-registration where user provides password.
    # For admin creation, password will be auto-generated by backend.
    pass

class UserAdminCreatePayload(BaseModel):
    """Payload for admin creating a new user. Password is auto-generated by backend."""
    email: EmailStr = Field(..., description="User's email address.")
    firstName: str = Field(..., min_length=1, max_length=50, description="User's first name.")
    lastName: str = Field(..., min_length=1, max_length=50, description="User's last name.")
    status: Literal["active", "disabled", "pending_verification"] = Field(default="pending_verification", description="Initial account status.")
    assignedRoleIds: Optional[List[str]] = Field(default_factory=list, description="List of role IDs to assign initially.")
    # Other fields like phone, skills can be added here if settable at creation by admin

class UserUpdate(BaseModel):
    firstName: Optional[str] = Field(None, min_length=1, max_length=50)
    lastName: Optional[str] = Field(None, min_length=1, max_length=50)
    phone: Optional[str] = None
    emergencyContactDetails: Optional[str] = None
    skills: Optional[List[SkillItem]] = None
    qualifications: Optional[List[str]] = None
    trainings: Optional[List[TrainingItem]] = None
    preferences: Optional[str] = None 
    profilePictureUrl: Optional[str] = None
    availability: Optional[UserAvailability] = None 
    notes: Optional[str] = None # Added notes for admin updates
    
    assignedRoleIds: Optional[List[str]] = None # For admin updates
    status: Optional[Literal["active", "disabled", "pending_verification"]] = None # For admin updates
    
    model_config = ConfigDict(extra='forbid')

class UserInDBBase(UserBase):
    id: str = Field(..., description="User's unique ID (matches Firebase Auth UID).")
    status: str = Field(default="pending_verification", description="User's account status.")
    assignedRoleIds: List[str] = Field(default_factory=list, description="List of role IDs assigned to the user.")
    notes: Optional[str] = Field(None, description="Administrative notes about the user.") # Added notes
    createdAt: datetime = Field(..., description="Timestamp of user creation.")
    updatedAt: datetime = Field(..., description="Timestamp of last update.")
    lastLoginAt: Optional[datetime] = Field(None, description="Timestamp of last login.")
    
    model_config = ConfigDict(from_attributes=True)

class UserResponse(UserInDBBase):
    assignedRoleNames: Optional[List[str]] = Field(default_factory=list, description="Names of assigned roles.")
    privileges: Dict[str, List[str]] = Field(default_factory=dict, description="Consolidated privileges of the user.")
    isSysadmin: bool = Field(default=False, description="Indicates if the user has the sysadmin role.")

class UserAdminCreateResponse(UserResponse):
    """Response after admin creates a user, includes the auto-generated password."""
    generatedPassword: str = Field(..., description="The auto-generated initial password for the new user.")


class UserListResponse(BaseModel): 
    id: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    email: EmailStr
    status: str
    assignedRoleIds: Optional[List[str]] = Field(default_factory=list, description="List of role IDs assigned to the user.")
    assignedRoleNames: Optional[List[str]] = Field(default_factory=list, description="Names of assigned roles.")
    createdAt: datetime
    profilePictureUrl: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class UserSearchResponseItem(BaseModel):
    id: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    email: EmailStr
    model_config = ConfigDict(from_attributes=True)