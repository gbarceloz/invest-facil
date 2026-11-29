import { useEffect, useState } from "react";
import { Alert as NativeAlert, Image, Linking, Pressable, StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import * as ImagePicker from "expo-image-picker";
import { File, UploadTask, UploadType } from "expo-file-system";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Bell,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserRound,
} from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { queryKeys } from "@/features/dashboard/queries";
import {
  useProfile,
  useRevokeAllSessions,
  useRevokeSession,
  useSessions,
} from "@/features/profile/queries";
import { api, ApiError } from "@/services/api/client";
import { getAccessToken } from "@/services/auth/session-tokens";
import { apiUrl as buildApiUrl } from "@/utils/env";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";
import { dateShort, dateTime, initials } from "@/utils/format";
import type { SessionInfo, User } from "@/types/api";

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const clearSession = useAuthStore((state) => state.clearSession);

  const profileQuery = useProfile();
  const sessionsQuery = useSessions();
  const revokeSession = useRevokeSession();
  const revokeAll = useRevokeAllSessions();

  const profile = profileQuery.data ?? user;
  const sessions = sessionsQuery.data ?? [];
  const refreshing =
    profileQuery.isRefetching || sessionsQuery.isRefetching;

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [resending, setResending] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing && profile?.name) setNameDraft(profile.name);
  }, [profile?.name, editing]);

  const refresh = () => {
    void Promise.all([profileQuery.refetch(), sessionsQuery.refetch()]);
  };

  async function saveName() {
    if (nameDraft.trim().length < 2) {
      setProfileError("O nome deve ter entre 2 e 120 caracteres.");
      return;
    }
    setSavingName(true);
    setProfileError(null);
    setNotice(null);
    try {
      const updated = await api.patch<User>("/api/v1/users/me", {
        name: nameDraft.trim(),
      });
      setUser(updated);
      queryClient.setQueryData(queryKeys.profile, updated);
      setEditing(false);
      setNotice("Perfil atualizado.");
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "Não foi possível atualizar o perfil.",
      );
    } finally {
      setSavingName(false);
    }
  }

  async function resendVerification() {
    if (!profile) return;
    setResending(true);
    setProfileError(null);
    setNotice(null);
    try {
      await api.post("/api/v1/auth/resend-verification", { email: profile.email });
      setNotice("Se o e-mail estiver pendente, um novo link foi enviado.");
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "Não foi possível reenviar o e-mail.",
      );
    } finally {
      setResending(false);
    }
  }

  async function pickAvatar() {
    if (avatarBusy) return;
    setProfileError(null);
    setNotice(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setProfileError("Permita o acesso às fotos para alterar o avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setAvatarBusy(true);
    try {
      const updated = await uploadAvatarFile(asset.uri, asset.mimeType ?? "image/jpeg");
      setUser(updated);
      queryClient.setQueryData(queryKeys.profile, updated);
      setNotice("Foto de perfil atualizada.");
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "Não foi possível atualizar a foto.",
      );
    } finally {
      setAvatarBusy(false);
    }
  }

  function confirmRemoveAvatar() {
    NativeAlert.alert("Remover foto de perfil?", "O avatar volta a usar suas iniciais.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => void removeAvatar(),
      },
    ]);
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    setProfileError(null);
    setNotice(null);
    try {
      const updated = await api.delete<User>("/api/v1/users/me/avatar");
      setUser(updated);
      queryClient.setQueryData(queryKeys.profile, updated);
      setNotice("Foto de perfil removida.");
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "Não foi possível remover a foto.",
      );
    } finally {
      setAvatarBusy(false);
    }
  }

  const handleLogout = () => {
    NativeAlert.alert("Sair da conta", "Você precisará entrar novamente para continuar.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: () => {
          void logout().finally(() => router.replace("/(auth)/entrar"));
        },
      },
    ]);
  };

  const handleRevoke = (session: SessionInfo) => {
    NativeAlert.alert(
      session.current ? "Encerrar esta sessão" : "Encerrar sessão",
      session.current
        ? "Esta é a sessão atual. Você será desconectado deste dispositivo."
        : "A sessão será encerrada imediatamente.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Encerrar",
          style: "destructive",
          onPress: () => {
            revokeSession.mutate(session.id, {
              onSuccess: () => {
                if (session.current) {
                  clearSession();
                  router.replace("/(auth)/entrar");
                }
              },
            });
          },
        },
      ],
    );
  };

  const handleRevokeAll = () => {
    NativeAlert.alert(
      "Encerrar todas as sessões",
      "Todos os dispositivos serão desconectados, inclusive este.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Encerrar todas",
          style: "destructive",
          onPress: () => {
            revokeAll.mutate(undefined, {
              onSuccess: () => {
                clearSession();
                router.replace("/(auth)/entrar");
              },
            });
          },
        },
      ],
    );
  };

  const version = Constants.expoConfig?.version ?? "0.1.0";
  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "padrão por plataforma";

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScreenHeader
        eyebrow="Sua conta"
        title="Seu perfil"
        description="Seus dados, segurança e sessões do Invest Fácil."
      />

      {profileQuery.isLoading && !profile ? (
        <ProfileSkeleton />
      ) : profile ? (
        <View style={styles.stack}>
          {profileError ? <Alert>{profileError}</Alert> : null}
          {notice ? <Alert tone="success">{notice}</Alert> : null}

          <Card>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                {profile.avatarUrl ? (
                  <Image source={{ uri: absoluteAvatarUrl(profile.avatarUrl) }} style={styles.avatarImage} />
                ) : (
                  <AppText variant="h2" color={palette.accent}>
                    {initials(profile.name)}
                  </AppText>
                )}
              </View>
              <View style={styles.identity}>
                {editing ? (
                  <View style={styles.editBlock}>
                    <TextField
                      value={nameDraft}
                      onChangeText={setNameDraft}
                      label="Nome"
                      maxLength={120}
                      autoCapitalize="words"
                      autoFocus
                    />
                    <View style={styles.editActions}>
                      <Button
                        label="Salvar"
                        size="sm"
                        onPress={saveName}
                        loading={savingName}
                      />
                      <Button
                        label="Cancelar"
                        variant="ghost"
                        size="sm"
                        onPress={() => {
                          setNameDraft(profile.name);
                          setEditing(false);
                        }}
                      />
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.nameRow}>
                      <AppText variant="h2" numberOfLines={2} style={styles.name}>
                        {profile.name}
                      </AppText>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Editar nome"
                        onPress={() => {
                          setNameDraft(profile.name);
                          setEditing(true);
                        }}
                        hitSlop={8}
                        style={styles.editButton}
                      >
                        <Pencil size={13} color={palette.textMuted} />
                      </Pressable>
                    </View>
                    <AppText variant="small" color={palette.textMuted} numberOfLines={1} style={styles.email}>
                      {profile.email}
                    </AppText>
                    <View style={styles.badges}>
                      {profile.emailVerified ? (
                        <Badge icon={<BadgeCheck size={11} color={palette.success} />} label="E-mail verificado" tone="success" />
                      ) : (
                        <Badge icon={<Mail size={11} color={palette.accent} />} label="E-mail pendente" tone="accent" />
                      )}
                      {profile.role === "ADMIN" ? (
                        <Badge icon={<ShieldCheck size={11} color={palette.accent} />} label="Admin" tone="accent" />
                      ) : null}
                    </View>
                  </>
                )}
              </View>
            </View>

            <View style={styles.memberSince}>
              <AppText variant="caption" color={palette.textMuted} style={styles.metaLabel}>
                Membro desde
              </AppText>
              <AppText variant="small" color={palette.textSecondary}>
                {dateShort(profile.createdAt)}
              </AppText>
            </View>

            <View style={styles.avatarActions}>
              <Button
                label={avatarBusy ? "Enviando..." : "Alterar foto"}
                variant="secondary"
                size="sm"
                onPress={() => void pickAvatar()}
                loading={avatarBusy}
              />
              {profile.avatarUrl ? (
                <Button
                  label="Remover foto"
                  variant="ghost"
                  size="sm"
                  onPress={confirmRemoveAvatar}
                  disabled={avatarBusy}
                />
              ) : null}
            </View>

            {!profile.emailVerified ? (
              <Button
                label="Reenviar e-mail de confirmação"
                variant="secondary"
                size="sm"
                onPress={resendVerification}
                loading={resending}
                fullWidth
                style={styles.verifyButton}
              />
            ) : null}
          </Card>

          <View>
            <SectionTitle title="Conta e segurança" />
            <Card padded={false} style={styles.listCard}>
              <InfoRow
                icon={<Mail size={16} color={palette.textSecondary} />}
                label="E-mail"
                value={profile.emailVerified ? "Verificado" : "Pendente"}
                valueColor={profile.emailVerified ? palette.success : palette.accent}
                first
              />
              <InfoRow
                icon={<KeyRound size={16} color={palette.textSecondary} />}
                label="Autenticação em duas etapas"
                value={profile.mfaEnabled ? "Ativada" : "Desativada"}
                valueColor={profile.mfaEnabled ? palette.success : palette.textMuted}
              />
              <InfoRow
                icon={<ShieldCheck size={16} color={palette.textSecondary} />}
                label="Sessões ativas"
                value={sessionsQuery.data ? String(sessions.length) : "—"}
              />
            </Card>
            <Button
              label="Segurança e senha"
              variant="secondary"
              size="sm"
              onPress={() => router.push("/seguranca")}
              fullWidth
              style={styles.securityButton}
            />
            <Button
              label="Metas financeiras"
              variant="secondary"
              size="sm"
              onPress={() => router.push("/metas")}
              fullWidth
              style={styles.securityButton}
            />
            <Button
              label="Renda fixa e CDI"
              variant="secondary"
              size="sm"
              onPress={() => router.push("/renda-fixa")}
              fullWidth
              style={styles.securityButton}
            />
            <Button
              label="Paper trading"
              variant="secondary"
              size="sm"
              onPress={() => router.push("/paper")}
              fullWidth
              style={styles.securityButton}
            />
            <Button
              label="Notificações"
              variant="secondary"
              size="sm"
              leftIcon={<Bell size={14} color={palette.text} />}
              onPress={() => router.push("/notificacoes")}
              fullWidth
              style={styles.securityButton}
            />
          </View>

          <View>
            <SectionTitle title="Sessões" />
            {sessionsQuery.isError ? (
              <Card>
                <AppText variant="small" color={palette.textMuted}>
                  Não foi possível carregar suas sessões agora.
                </AppText>
              </Card>
            ) : sessionsQuery.isLoading && sessions.length === 0 ? (
              <Card>
                <Skeleton width="70%" height={16} />
                <Skeleton width="45%" height={12} style={{ marginTop: spacing.xs }} />
              </Card>
            ) : sessions.length === 0 ? (
              <Card>
                <AppText variant="small" color={palette.textMuted}>
                  Nenhuma sessão ativa encontrada.
                </AppText>
              </Card>
            ) : (
              <Card padded={false} style={styles.listCard}>
                {sessions.map((session, index) => (
                  <View key={session.id} style={[styles.sessionRow, index > 0 && styles.divider]}>
                    <View style={styles.sessionIcon}>
                      <Smartphone size={16} color={session.current ? palette.accent : palette.textSecondary} />
                    </View>
                    <View style={styles.sessionInfo}>
                      <View style={styles.sessionTitleRow}>
                        <AppText variant="small" numberOfLines={1} style={styles.sessionTitle}>
                          {deviceLabel(session)}
                        </AppText>
                        {session.current ? (
                          <AppText variant="caption" color={palette.accent} style={styles.current}>
                            atual
                          </AppText>
                        ) : null}
                      </View>
                      <AppText variant="small" color={palette.textMuted} numberOfLines={1} style={styles.sessionMeta}>
                        {session.ip ?? "IP não informado"} · desde {dateTime(session.createdAt)}
                      </AppText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Encerrar sessão"
                      onPress={() => handleRevoke(session)}
                      hitSlop={8}
                      style={styles.revoke}
                    >
                      <Trash2 size={15} color={palette.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </Card>
            )}

            {revokeSession.isError || revokeAll.isError ? (
              <View style={styles.inlineAlert}>
                <Alert>
                  Não foi possível encerrar a sessão. Tente novamente.
                </Alert>
              </View>
            ) : null}

            {sessions.length > 1 ? (
              <Button
                label="Encerrar todas as sessões"
                variant="secondary"
                size="sm"
                leftIcon={<LogOut size={14} color={palette.text} />}
                onPress={handleRevokeAll}
                loading={revokeAll.isPending}
                fullWidth
                style={styles.revokeAll}
              />
            ) : null}
          </View>

          <View>
            <SectionTitle title="Aplicativo" />
            <Card padded={false} style={styles.listCard}>
              <InfoRow
                icon={<UserRound size={16} color={palette.textSecondary} />}
                label="Versão"
                value={version}
                first
              />
              {__DEV__ ? (
                <InfoRow
                  icon={<Smartphone size={16} color={palette.textSecondary} />}
                  label="API"
                  value={apiUrl}
                  small
                />
              ) : null}
            </Card>
          </View>

          <View>
            <SectionTitle title="Legal" />
            <Button
              label="Termos de uso"
              variant="secondary"
              size="sm"
              onPress={() => void Linking.openURL("https://invest-facil-beige.vercel.app/termos")}
              fullWidth
              style={styles.securityButton}
            />
            <Button
              label="Política de privacidade"
              variant="secondary"
              size="sm"
              onPress={() => void Linking.openURL("https://invest-facil-beige.vercel.app/privacidade")}
              fullWidth
              style={styles.securityButton}
            />
          </View>

          <Button
            label="Sair da conta"
            variant="danger"
            leftIcon={<LogOut size={15} color={palette.danger} />}
            onPress={handleLogout}
            fullWidth
          />

          <Button
            label="Excluir minha conta"
            variant="ghost"
            leftIcon={<Trash2 size={15} color={palette.textMuted} />}
            onPress={() => router.push("/excluir-conta")}
            fullWidth
            style={styles.deleteAccount}
          />

          <Disclaimer />
        </View>
      ) : (
        <View style={styles.stack}>
          <Alert>Não foi possível carregar seu perfil agora.</Alert>
          <Button label="Tentar novamente" variant="secondary" onPress={refresh} fullWidth />
          <Button label="Sair da conta" variant="ghost" onPress={handleLogout} fullWidth />
        </View>
      )}
    </Screen>
  );
}

function absoluteAvatarUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value : buildApiUrl(value);
}

async function uploadAvatarFile(uri: string, mimeType: string): Promise<User> {
  const token = getAccessToken();
  if (!token) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sua sessão expirou. Entre novamente.");
  }
  const task = new UploadTask(new File(uri), buildApiUrl("/api/v1/users/me/avatar"), {
    httpMethod: "POST",
    uploadType: UploadType.MULTIPART,
    fieldName: "file",
    mimeType,
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await task.uploadAsync();
  if (result.status < 200 || result.status >= 300) {
    let code = "AVATAR_UPLOAD_FAILED";
    let message = "Não foi possível atualizar a foto.";
    try {
      const body = JSON.parse(result.body) as { code?: string; message?: string };
      code = body.code ?? code;
      message = body.message ?? message;
    } catch {
      // Resposta não JSON: mantém a mensagem padrão.
    }
    throw new ApiError(result.status, code, message);
  }
  return JSON.parse(result.body) as User;
}

function Badge({
  icon,
  label,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  tone: "success" | "accent";
}) {
  const color = tone === "success" ? palette.success : palette.accent;
  const background = tone === "success" ? palette.successWash : palette.accentWash;
  const border = tone === "success" ? "rgba(52,211,153,0.26)" : palette.accentBorder;

  return (
    <View style={[styles.badge, { backgroundColor: background, borderColor: border }]}>
      {icon}
      <AppText variant="caption" color={color} style={styles.badgeText}>
        {label}
      </AppText>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  valueColor = palette.textSecondary,
  first = false,
  small = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  first?: boolean;
  small?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !first && styles.divider]}>
      <View style={styles.infoIcon}>{icon}</View>
      <AppText variant="small" style={styles.infoLabel}>
        {label}
      </AppText>
      <AppText
        variant={small ? "caption" : "small"}
        color={valueColor}
        numberOfLines={1}
        style={styles.infoValue}
      >
        {value}
      </AppText>
    </View>
  );
}

function deviceLabel(session: SessionInfo): string {
  if (session.current) return "Este dispositivo";
  const ua = session.userAgent ?? "";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ios/i.test(ua)) return "iPhone / iPad";
  if (/windows/i.test(ua)) return "Windows";
  if (/macintosh|mac os/i.test(ua)) return "Mac";
  if (/linux/i.test(ua)) return "Linux";
  return "Outro dispositivo";
}

function ProfileSkeleton() {
  return (
    <View style={styles.stack}>
      <Card>
        <View style={styles.profileHeader}>
          <Skeleton width={64} height={64} radius={32} />
          <View style={styles.identity}>
            <Skeleton width="60%" height={20} />
            <Skeleton width="80%" height={12} />
            <Skeleton width="45%" height={20} radius={radii.sm} />
          </View>
        </View>
      </Card>
      <Skeleton width="100%" height={150} radius={radii.lg} />
      <Skeleton width="100%" height={120} radius={radii.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.lg,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  identity: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  name: {
    flex: 1,
  },
  editButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    marginTop: 1,
  },
  editBlock: {
    gap: spacing.xs,
  },
  editActions: {
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "flex-end",
  },
  email: {
    marginTop: 2,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xxs,
    marginTop: spacing.xs,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  memberSince: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.sm,
  },
  verifyButton: {
    marginTop: spacing.sm,
  },
  securityButton: {
    marginTop: spacing.sm,
  },
  metaLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  listCard: {
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 54,
    paddingHorizontal: spacing.md,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  infoIcon: {
    width: 28,
    alignItems: "center",
  },
  infoLabel: {
    flex: 1,
    fontSize: 12,
  },
  infoValue: {
    maxWidth: "45%",
    textAlign: "right",
    fontSize: 10,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  sessionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  sessionTitle: {
    fontSize: 12,
    flexShrink: 1,
  },
  current: {
    fontSize: 10,
    letterSpacing: 0.7,
  },
  sessionMeta: {
    fontSize: 10,
    marginTop: 2,
  },
  revoke: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
  },
  inlineAlert: {
    marginTop: spacing.xs,
  },
  revokeAll: {
    marginTop: spacing.sm,
  },
  deleteAccount: {
    marginTop: -spacing.xxs,
  },
});

