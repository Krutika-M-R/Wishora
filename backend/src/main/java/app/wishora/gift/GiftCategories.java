package app.wishora.gift;

import java.util.List;

public final class GiftCategories {
    public static final List<String> ALL = List.of(
            "Birthday",
            "Fashion",
            "Electronics",
            "Jewellery",
            "Home",
            "Books",
            "Beauty",
            "Personalized gifts",
            "Experiences",
            "Toys",
            "Food & treats",
            "Wellness"
    );

    public static final List<String> POPULAR_SEARCHES = List.of(
            "birthday gifts",
            "personalized gifts",
            "wireless headphones",
            "silver jewellery",
            "home decor",
            "skincare gift set"
    );

    private GiftCategories() {}
}
