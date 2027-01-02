package com.example.loginweb;

import com.example.loginweb.web.SessionKeys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@SpringBootTest
@AutoConfigureMockMvc
class LoginFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void homeRedirectsToLoginWhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?redirect=%2F"));
    }

    @Test
    void loginPageRenders() throws Exception {
        mockMvc.perform(get("/login"))
                .andExpect(status().isOk())
                .andExpect(view().name("login"))
                .andExpect(content().string(containsString("账号登录")));
    }

    @Test
    void loginWithValidCredentialsStartsSession() throws Exception {
        MvcResult result = mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(session).isNotNull();
        assertThat(session.getAttribute(SessionKeys.LOGIN_USER)).isEqualTo("demo");
    }

    @Test
    void loginWithWrongPasswordShowsError() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "wrong"))
                .andExpect(status().isOk())
                .andExpect(view().name("login"))
                .andExpect(model().attribute("error", "用户名或密码错误"))
                .andExpect(model().attribute("username", "demo"));
    }

    @Test
    void loginRejectsBlankCredentials() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "  ")
                        .param("password", ""))
                .andExpect(status().isOk())
                .andExpect(model().attribute("error", "请输入用户名和密码"));
    }

    @Test
    void homeRendersForAuthenticatedSession() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionKeys.LOGIN_USER, "demo");

        mockMvc.perform(get("/").session(session))
                .andExpect(status().isOk())
                .andExpect(view().name("home"))
                .andExpect(content().string(containsString("demo")));
    }

    @Test
    void logoutInvalidatesSession() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionKeys.LOGIN_USER, "demo");

        mockMvc.perform(post("/logout").session(session))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?logout"));

        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void loginReturnsToRequestedPage() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/report"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/report"));
    }

    @Test
    void loginIgnoresExternalRedirect() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "https://evil.example.com"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));
    }

    @Test
    void loginIgnoresRedirectHidingAnotherHost() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/\t/evil.example.com"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/\\evil.example.com"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "//evil.example.com"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/{x}"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/中文"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/../"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));
    }

    @Test
    void loginKeepsQueryStringOfRedirectedPage() throws Exception {
        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/game?note=a..b"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/game?note=a..b"));

        mockMvc.perform(post("/login")
                        .param("username", "demo")
                        .param("password", "123456")
                        .param("redirect", "/game#sec..1"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/game#sec..1"));
    }

    @Test
    void loginReplacesAnExistingSession() throws Exception {
        MockHttpSession oldSession = new MockHttpSession();

        MvcResult result = mockMvc.perform(post("/login")
                        .session(oldSession)
                        .param("username", "demo")
                        .param("password", "123456"))
                .andExpect(status().is3xxRedirection())
                .andReturn();

        assertThat(oldSession.isInvalid()).isTrue();
        MockHttpSession newSession = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(newSession).isNotNull().isNotSameAs(oldSession);
        assertThat(newSession.getAttribute(SessionKeys.LOGIN_USER)).isEqualTo("demo");
    }

    @Test
    void gamePageRequiresLogin() throws Exception {
        mockMvc.perform(get("/game"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?redirect=%2Fgame"));
    }

    @Test
    void gamePageRendersForAuthenticatedSession() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionKeys.LOGIN_USER, "demo");

        String body = mockMvc.perform(get("/game").session(session))
                .andExpect(status().isOk())
                .andExpect(view().name("game"))
                .andExpect(content().string(containsString("id=\"board\"")))
                .andExpect(content().string(containsString("id=\"levelSelect\"")))
                .andExpect(content().string(containsString("id=\"speedSelect\"")))
                .andExpect(content().string(containsString("id=\"overlay\"")))
                .andExpect(content().string(containsString("id=\"overlayTitle\"")))
                .andExpect(content().string(containsString("id=\"overlayText\"")))
                .andExpect(content().string(containsString("id=\"startBtn\"")))
                .andExpect(content().string(containsString("id=\"nextBtn\"")))
                .andExpect(content().string(containsString("id=\"levelDesc\"")))
                .andExpect(content().string(containsString("id=\"score\"")))
                .andExpect(content().string(containsString("id=\"progress\"")))
                .andExpect(content().string(containsString("id=\"best\"")))
                .andReturn().getResponse().getContentAsString();

        // snake.js reads SnakeRules at load, so the rules script has to come first.
        int rules = body.indexOf("/js/snake-rules.js");
        assertThat(rules).isNotNegative();
        assertThat(body.indexOf("/js/snake.js")).isGreaterThan(rules);
    }

    @Test
    void gamePageWithMatrixParamsStillRendersGame() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionKeys.LOGIN_USER, "demo");

        mockMvc.perform(get("/game;v=1").session(session))
                .andExpect(status().isOk())
                .andExpect(view().name("game"));
    }

    @Test
    void gameScriptIsServedWithoutLogin() throws Exception {
        mockMvc.perform(get("/js/snake-rules.js"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/javascript"));

        mockMvc.perform(get("/js/snake.js"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/javascript"));
    }

    @Test
    void homePageLinksToGame() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionKeys.LOGIN_USER, "demo");

        mockMvc.perform(get("/").session(session))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("href=\"/game\"")));
    }
}
