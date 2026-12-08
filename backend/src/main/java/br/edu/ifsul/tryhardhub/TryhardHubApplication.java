package br.edu.ifsul.tryhardhub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TryhardHubApplication {
    public static void main(String[] args) {
        SpringApplication.run(TryhardHubApplication.class, args);
    }
}
