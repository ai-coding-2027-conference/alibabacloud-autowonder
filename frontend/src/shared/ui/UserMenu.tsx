import { Avatar, Dropdown } from 'antd';
import { useTranslation } from 'react-i18next';
import { LogoutOutlined } from '@ant-design/icons';
import { AwStrokeIcon } from '@/shared/ui/AwStrokeIcon';
import { humanAvatarColor } from '@/shared/ui/AiIdentity';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/auth/store';
import { logout } from '@/features/auth/api';
/** Shared signed-in account control for workspace selection and app headers. */
export function UserMenu() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clear = useAuthStore((s) => s.clear);
  const displayName = user?.nickname?.trim() || user?.username?.trim() || '';
  const avatarText = Array.from(displayName || 'U')[0].toUpperCase();
  const handleLogout = async () => {
    if (refreshToken) {
      try { await logout(refreshToken); } catch { /* ignore */ }
    }
    clear();
    queryClient.clear();
    navigate('/login');
  };

  const userMenuItems = [
    { key: 'profile-settings', label: t('account.settings'), icon: <AwStrokeIcon name="user" size={14} />, onClick: () => navigate('/profile/settings') },
    { type: 'divider' as const },
    { key: 'logout', label: t('account.logout'), icon: <LogoutOutlined />, onClick: handleLogout },
  ];

  return (
    <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
      <button type="button" aria-label={t('account.menu')} title={displayName || undefined}
        className="aw-user-avatar aw-user-avatar--profile">
        <Avatar
          size={30}
          style={{
            backgroundColor: humanAvatarColor(displayName || 'U'),
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >{avatarText}</Avatar>
        {displayName ? <span className="aw-user-avatar-name">{displayName}</span> : null}
        <AwStrokeIcon name="chev-d" size={12} className="aw-user-avatar-caret" />
      </button>
    </Dropdown>
  );
}
