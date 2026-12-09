package app.wishora.auth;

import app.wishora.common.exception.ApiException;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender mailSender;
    private final String host;
    private final String username;
    private final String password;
    private final String from;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${SMTP_HOST:}") String host,
            @Value("${SMTP_USER:}") String username,
            @Value("${SMTP_PASSWORD:}") String password,
            @Value("${SMTP_FROM:}") String from
    ) {
        this.mailSender = mailSender;
        this.host = host;
        this.username = username;
        this.password = password;
        this.from = from;
    }

    public void sendVerificationCode(String email, String code) {
        send(email, "Your Wishora verification code",
                "Your Wishora verification code is " + code
                        + ". It expires in 10 minutes. If you did not request it, you can ignore this email.");
    }

    public void sendLoginNotice(String email) {
        String time = Instant.now().toString();
        send(email, "A successful sign-in to your Wishora account",
                "A successful sign-in to your Wishora account was completed at " + time
                        + ". If this was not you, secure your email account and contact Wishora support.");
    }

    public void sendWelcomeEmail(String email, String username) {
        send(email, "Welcome to Wishora!",
                "You are part of Wishora now, " + username + ". Welcome to Wishora!");
    }

    private void send(String email, String subject, String body) {
        if (host.isBlank() || username.isBlank() || password.isBlank() || from.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_UNAVAILABLE",
                    "Email delivery is not configured on the server.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        message.setSubject(subject);
        message.setText(body);
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            logger.error("Wishora email delivery failed", exception);
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_UNAVAILABLE",
                    "Email delivery is temporarily unavailable. Please try again later.");
        }
    }
}
