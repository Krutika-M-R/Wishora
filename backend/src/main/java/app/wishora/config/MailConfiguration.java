package app.wishora.config;

import java.util.Properties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

@Configuration
public class MailConfiguration {
    @Bean
    JavaMailSender javaMailSender(
            @Value("${SMTP_HOST:}") String host,
            @Value("${SMTP_PORT:587}") int port,
            @Value("${SMTP_USER:}") String username,
            @Value("${SMTP_PASSWORD:}") String password,
            @Value("${SMTP_SECURE:false}") boolean secure
    ) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        if (!host.isBlank()) {
            sender.setHost(host);
        }
        sender.setPort(port);
        if (!username.isBlank()) {
            sender.setUsername(username);
        }
        if (!password.isBlank()) {
            sender.setPassword(password);
        }

        Properties properties = sender.getJavaMailProperties();
        properties.put("mail.smtp.auth", !username.isBlank());
        properties.put("mail.smtp.ssl.enable", secure);
        properties.put("mail.smtp.starttls.enable", !secure);
        properties.put("mail.smtp.starttls.required", !secure);
        properties.put("mail.smtp.connectiontimeout", "5000");
        properties.put("mail.smtp.timeout", "5000");
        properties.put("mail.smtp.writetimeout", "5000");
        return sender;
    }
}
