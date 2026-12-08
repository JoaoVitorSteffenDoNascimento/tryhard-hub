package br.edu.ifsul.tryhardhub.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.io.File;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.Arrays;

@Configuration
public class PostgresDataSourceConfig {

    private static final Logger log = LoggerFactory.getLogger(PostgresDataSourceConfig.class);

    @Value("${tryhard.db.url:}")
    private String databaseUrl;

    @Value("${tryhard.db.host:localhost}")
    private String host;

    @Value("${tryhard.db.port:5432}")
    private int port;

    @Value("${tryhard.db.name:tryhardhub}")
    private String dbName;

    @Value("${tryhard.db.username:postgres}")
    private String username;

    @Value("${tryhard.db.password:postgres}")
    private String password;

    @Value("${tryhard.db.embedded:true}")
    private boolean allowEmbedded;

    private final Environment environment;
    private EmbeddedPostgres embeddedPostgres;

    public PostgresDataSourceConfig(Environment environment) {
        this.environment = environment;
    }

    @Bean
    public DataSource dataSource() throws Exception {
        // 1. Produção / Render: DATABASE_URL (postgres://user:pass@host[:port]/db)
        if (databaseUrl != null && !databaseUrl.isBlank()) {
            return fromDatabaseUrl(databaseUrl.trim());
        }

        boolean isProdProfile = Arrays.asList(environment.getActiveProfiles()).contains("prod");

        // 2. Host externo configurado ou PostgreSQL rodando na porta informada
        if (isPortOpen(host, port)) {
            log.info("Conectando ao PostgreSQL em {}:{}", host, port);
            ensureDatabaseExists("jdbc:postgresql://" + host + ":" + port + "/postgres", username, password, dbName);
            return buildHikari("jdbc:postgresql://" + host + ":" + port + "/" + dbName, username, password);
        }

        if (isProdProfile || !allowEmbedded) {
            throw new IllegalStateException(
                "Ambiente de produção exige DATABASE_URL ou PostgreSQL acessível em " + host + ":" + port
            );
        }

        // 3. Desenvolvimento local com PostgreSQL nativo persistente em backend/pgdata
        File dataDir = new File("backend").isDirectory()
                ? new File("backend/pgdata")
                : new File("pgdata");
        if (!dataDir.exists()) {
            dataDir.mkdirs();
        }

        log.info("Iniciando PostgreSQL local persistente (limpo) em {} (porta {})", dataDir.getAbsolutePath(), port);
        EmbeddedPostgres.Builder builder = EmbeddedPostgres.builder()
                .setDataDirectory(dataDir)
                .setCleanDataDirectory(false);
        try {
            embeddedPostgres = builder.setPort(port).start();
        } catch (IOException ex) {
            log.warn("Porta {} indisponivel, usando porta automatica para PostgreSQL local: {}", port, ex.getMessage());
            embeddedPostgres = EmbeddedPostgres.builder()
                    .setDataDirectory(dataDir)
                    .setCleanDataDirectory(false)
                    .start();
        }

        int activePort = embeddedPostgres.getPort();
        ensureDatabaseExists("jdbc:postgresql://localhost:" + activePort + "/postgres", "postgres", "postgres", dbName);
        log.info("PostgreSQL local pronto na porta {} (database: {})", activePort, dbName);
        return buildHikari("jdbc:postgresql://localhost:" + activePort + "/" + dbName, "postgres", "postgres");
    }

    private DataSource fromDatabaseUrl(String rawUrl) {
        String trimmed = rawUrl.trim().replaceAll("^['\"]|['\"]$", "");
        String clean = trimmed.startsWith("jdbc:") ? trimmed.substring(5) : trimmed;
        URI uri = URI.create(clean);
        String dbHost = uri.getHost();
        int dbPort = uri.getPort() > 0 ? uri.getPort() : 5432;
        String path = uri.getPath() != null ? uri.getPath().replaceFirst("^/", "") : dbName;
        String query = uri.getQuery();

        String user = username;
        String pass = password;
        if (uri.getRawUserInfo() != null && !uri.getRawUserInfo().isBlank()) {
            String[] parts = uri.getRawUserInfo().split(":", 2);
            user = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
            if (parts.length > 1) {
                pass = URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
            }
        }

        boolean localHost = "localhost".equalsIgnoreCase(dbHost) || "127.0.0.1".equals(dbHost);
        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://")
                .append(dbHost).append(":").append(dbPort).append("/").append(path);
        if (query != null && !query.isBlank()) {
            String normalizedQuery = query.replace("channel_binding=", "channelBinding=");
            jdbc.append("?").append(normalizedQuery);
            if (!localHost && !normalizedQuery.contains("sslmode=")) {
                jdbc.append("&sslmode=require");
            }
        } else if (!localHost) {
            jdbc.append("?sslmode=require");
        }

        log.info("Conectando ao PostgreSQL de produção em {}:{}/{}", dbHost, dbPort, path);
        return buildHikari(jdbc.toString(), user, pass);
    }

    private boolean isPortOpen(String targetHost, int targetPort) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(targetHost, targetPort), 400);
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private void ensureDatabaseExists(String adminUrl, String user, String pass, String targetDb) throws Exception {
        try (Connection conn = DriverManager.getConnection(adminUrl, user, pass);
             Statement st = conn.createStatement()) {
            ResultSet rs = st.executeQuery("SELECT 1 FROM pg_database WHERE datname = '" + targetDb + "'");
            if (!rs.next()) {
                st.execute("CREATE DATABASE " + targetDb);
            }
        }
    }

    private HikariDataSource buildHikari(String jdbcUrl, String user, String pass) {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        config.setUsername(user);
        config.setPassword(pass);
        config.setDriverClassName("org.postgresql.Driver");
        config.setMaximumPoolSize(6);
        config.setMinimumIdle(1);
        config.setConnectionTimeout(20000);
        config.setIdleTimeout(300000);
        config.setMaxLifetime(600000);
        config.setKeepaliveTime(120000);
        return new HikariDataSource(config);
    }

    @PreDestroy
    public void stopEmbeddedPostgres() {
        if (embeddedPostgres != null) {
            try {
                embeddedPostgres.close();
            } catch (IOException e) {
                log.warn("Erro ao encerrar PostgreSQL local: {}", e.getMessage());
            }
        }
    }
}
