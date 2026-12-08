package br.edu.ifsul.tryhardhub.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaWebController {

    @GetMapping({"/login", "/register", "/cadastro", "/lobby", "/buscar", "/perfil"})
    public String forwardSpa() {
        return "forward:/index.html";
    }
}
