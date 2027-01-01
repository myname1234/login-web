package com.example.loginweb.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class GameController {

    @GetMapping("/game")
    public String game(HttpServletRequest request, Model model) {
        HttpSession session = request.getSession(false);
        model.addAttribute("username", session.getAttribute(SessionKeys.LOGIN_USER));
        return "game";
    }
}
