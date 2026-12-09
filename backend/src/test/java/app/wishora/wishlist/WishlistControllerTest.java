package app.wishora.wishlist;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import app.wishora.wishlist.WishlistResponses.WishlistDetail;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(WishlistController.class)
@Import(SecurityConfiguration.class)
class WishlistControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WishlistService wishlistService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void listUsesTheAuthenticatedTokenSubjectAsOwner() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("owner-1");
        when(wishlistService.list("owner-1")).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/wishlists").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isEmpty());

        verify(wishlistService).list("owner-1");
    }

    @Test
    void createValidatesTheWishlistTitle() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("owner-1");

        mockMvc.perform(post("/api/v1/wishlists")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":" ","description":"Birthday","visibility":"PRIVATE"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"));
    }

    @Test
    void wishlistRoutesRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/wishlists"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void publicWishlistCanBeViewedWithoutAnAccount() throws Exception {
        when(wishlistService.getPublic("public-1")).thenReturn(new WishlistDetail(
                "public-1", "Gift ideas", null, WishlistVisibility.PUBLIC, List.of(), null, null));

        mockMvc.perform(get("/api/v1/wishlists/public/public-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.visibility").value("PUBLIC"))
                .andExpect(jsonPath("$.data.items").isEmpty());

        verify(wishlistService).getPublic("public-1");
    }
}
