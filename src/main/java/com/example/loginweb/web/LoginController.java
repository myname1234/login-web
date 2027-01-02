package com.example.loginweb.web;

import com.example.loginweb.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Optional;

@Controller
public class LoginController {

    private final UserService userService;

    public LoginController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/login")
    public String loginPage(@RequestParam(required = false) String redirect,
                            Model model,
                            HttpSession session) {
        if (session.getAttribute(SessionKeys.LOGIN_USER) != null) {
            return "redirect:/";
        }
        model.addAttribute("redirect", safeRedirect(redirect));
        return "login";
    }

    @PostMapping("/login")
    public String login(@RequestParam(required = false) String username,
                        @RequestParam(required = false) String password,
                        @RequestParam(required = false) String redirect,
                        HttpServletRequest request,
                        Model model) {
        if (username == null || username.isBlank() || password == null || password.isEmpty()) {
            model.addAttribute("error", "请输入用户名和密码");
            model.addAttribute("username", username);
            model.addAttribute("redirect", safeRedirect(redirect));
            return "login";
        }

        Optional<String> user = userService.authenticate(username, password);
        if (user.isEmpty()) {
            model.addAttribute("error", "用户名或密码错误");
            model.addAttribute("username", username.trim());
            model.addAttribute("redirect", safeRedirect(redirect));
            return "login";
        }

        // Issue a brand-new session on login so a pre-login session id cannot be reused.
        HttpSession oldSession = request.getSession(false);
        if (oldSession != null) {
            oldSession.invalidate();
        }
        request.getSession(true).setAttribute(SessionKeys.LOGIN_USER, user.get());

        String target = safeRedirect(redirect);
        return "redirect:" + (target != null ? target : "/");
    }

    @PostMapping("/logout")
    public String logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return "redirect:/login?logout";
    }

    /**
     * Only allow same-site relative paths, never protocol-relative or absolute URLs.
     * Anything outside printable ASCII is rejected as well: browsers strip tabs and
     * newlines before parsing ("/\t/evil.example.com" becomes a link to another site),
     * Spring expands {..} in a redirect target as a template variable (500), Tomcat
     * drops a Location header that holds characters above U+00FF, and Tomcat throws when
     * a ".." segment would leave the site (500).
     */
    private String safeRedirect(String redirect) {
        if (redirect == null || redirect.isBlank()) {
            return null;
        }
        String value = redirect.trim();
        if (!value.startsWith("/") || value.startsWith("//") || value.split("[?#]", 2)[0].contains("..")
                || value.chars().anyMatch(c -> c < 0x20 || c > 0x7E || c == '\\' || c == '{' || c == '}')) {
            return null;
        }
        return value;
    }
}
