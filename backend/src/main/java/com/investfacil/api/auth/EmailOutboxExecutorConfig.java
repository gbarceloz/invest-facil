package com.investfacil.api.auth;

import com.investfacil.api.config.AppProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.RejectedExecutionHandler;
import java.util.concurrent.ThreadPoolExecutor;

/**
 * Executor LIMITADO para o worker da outbox de e-mail (SEC-001-19).
 *
 * <p>Pool pequeno + fila limitada; NUNCA uma thread por e-mail e NUNCA pool
 * ilimitado. Saturação → {@link RejectedExecutionException}, tratada pelo
 * {@link EmailOutboxService} devolvendo a linha a PENDING. E-mail nunca
 * ocupa conexões/transações de banco. Shutdown aguarda (não perde em fila
 * já reivindicada; SENDING órfão é recuperado).</p>
 */
@Configuration
public class EmailOutboxExecutorConfig {

    public static final String EXECUTOR_BEAN_NAME = "emailOutboxExecutor";

    @Bean(name = EXECUTOR_BEAN_NAME)
    public ThreadPoolTaskExecutor emailOutboxExecutor(AppProperties properties) {
        AppProperties.Outbox cfg = properties.getMail().getOutbox();
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(Math.max(1, cfg.getExecutorCoreSize()));
        executor.setMaxPoolSize(Math.max(executor.getCorePoolSize(), cfg.getExecutorMaxSize()));
        executor.setQueueCapacity(Math.max(1, cfg.getExecutorQueueCapacity()));
        executor.setThreadNamePrefix("email-outbox-");
        executor.setAllowCoreThreadTimeOut(false);
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(20);
        // saturação: rejeitar (não bloquear, não crescer sem limite); caller trata
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.AbortPolicy());
        executor.initialize();
        return executor;
    }
}
