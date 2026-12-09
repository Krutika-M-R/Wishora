package app.wishora.occasion;

public final class OccasionEnums {
    private OccasionEnums() {}

    public enum JoinPermission {
        INVITE_AND_CONNECTIONS,
        ALL_CONNECTIONS,
        INVITE_OR_QR,
        SPECIFIC_GROUPS,
        ONLY_CHOSEN_PEOPLE
    }

    public enum Visibility {
        PUBLIC,
        CIRCLES,
        PEOPLE,
        ONLY_ME
    }
}
