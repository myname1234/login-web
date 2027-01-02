package com.example.loginweb.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {

    @GetMapping("/")
    public String home(HttpServletRequest request, Model model) {
        return page(request, model, "home");
    }

    @GetMapping("/game")
    public String game(HttpServletRequest request, Model model) {
        return page(request, model, "game");
    }

    private String page(HttpServletRequest request, Model model, String view) {
        HttpSession session = request.getSession(false);
        model.addAttribute("username", session.getAttribute(SessionKeys.LOGIN_USER));
        return view;
    }
}
