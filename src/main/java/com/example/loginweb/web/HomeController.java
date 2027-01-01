package com.example.loginweb.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {

    @GetMapping({"/", "/game"})
    public String page(HttpServletRequest request, Model model) {
        HttpSession session = request.getSession(false);
        model.addAttribute("username", session.getAttribute(SessionKeys.LOGIN_USER));
        return request.getRequestURI().endsWith("/game") ? "game" : "home";
    }
}
