from datetime import timedelta

PREGNANCY_DAYS = 280

# Target gestational week for each of the 8 ANC contacts.
# Default: WHO 2016 eight-contact model, adopted by Kenya MoH in 2022.
# Contact 1 means "by week 12". Verify against the Kenya MoH guideline /
# Mother and Child Health Handbook, and edit ONLY here.
ANC_TARGET_WEEKS = [12, 20, 26, 30, 34, 36, 38, 40]

# A contact is "due now" this many days before its target date,
# and "overdue" this many days after it.
DUE_NOW_WINDOW_DAYS = 7
OVERDUE_AFTER_DAYS = 7

EMERGENCY = "emergency"
URGENT = "urgent"
NONE = "none"

# Over-triage on purpose: for a safety checklist it is better to send
# someone to a facility unnecessarily than to reassure them wrongly.
DANGER_SIGNS = [
    {"code": "vaginal_bleeding", "label": "Vaginal bleeding", "level": EMERGENCY},
    {"code": "convulsions", "label": "Fits or convulsions", "level": EMERGENCY},
    {"code": "severe_headache", "label": "Severe headache with blurred vision", "level": EMERGENCY},
    {"code": "difficulty_breathing", "label": "Difficulty breathing", "level": EMERGENCY},
    {"code": "severe_abdominal_pain", "label": "Severe abdominal pain", "level": EMERGENCY},
    {"code": "fluid_leaking", "label": "Fluid leaking from the vagina", "level": EMERGENCY},
    {"code": "reduced_movement", "label": "Baby moving less than usual, or not at all", "level": URGENT},
    {"code": "fever", "label": "Fever or chills", "level": URGENT},
    {"code": "swelling", "label": "Swelling of the face or hands", "level": URGENT},
    {"code": "persistent_vomiting", "label": "Vomiting that will not stop", "level": URGENT},
    {"code": "painful_urination", "label": "Pain when passing urine", "level": URGENT},
]

_SIGNS_BY_CODE = {s["code"]: s for s in DANGER_SIGNS}

ADVICE = {
    EMERGENCY: (
        "Go to the nearest health facility now, or ask someone to take you. "
        "Do not wait for your next appointment."
    ),
    URGENT: (
        "Contact your health provider or visit a facility today. "
        "If you feel worse, go straight to the nearest facility."
    ),
    NONE: (
        "No danger signs selected. Keep attending your antenatal visits, "
        "and go to a facility if anything changes."
    ),
}

DISCLAIMER = (
    "This checklist does not replace a health worker. "
    "If you are worried, go to a health facility."
)


def gestation_days(due_date, today):
    return PREGNANCY_DAYS - (due_date - today).days


def trimester(weeks):
    if weeks < 13:
        return 1
    if weeks < 28:
        return 2
    return 3


def target_date(due_date, week):
    return due_date - timedelta(days=(40 - week) * 7)


def evaluate_signs(codes):
    matched = [_SIGNS_BY_CODE[c] for c in set(codes) if c in _SIGNS_BY_CODE]
    if any(s["level"] == EMERGENCY for s in matched):
        level = EMERGENCY
    elif matched:
        level = URGENT
    else:
        level = NONE
    return {
        "level": level,
        "matched": [{"code": s["code"], "label": s["label"]} for s in matched],
        "advice": ADVICE[level],
        "disclaimer": DISCLAIMER,
    }