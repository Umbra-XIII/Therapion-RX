import LoginScreen from './LoginScreen.jsx';
import { RX_ROLES } from '../data/roles.js';
import { g } from '../theme.js';

const CHIPS = [
  { color: g.cyan, icon: 'fingerprint', label: '2FA · biometric ready' },
  { color: g.green, icon: 'shield-check', label: 'Hash-chained audit' },
];

export default function RxLogin(props) {
  return (
    <LoginScreen
      app="rx"
      roles={RX_ROLES}
      accent={g.violet}
      glowTint="rgba(155,92,255,.16)"
      wordmark="THERAPION"
      wordmarkSize={40}
      wordmarkSpacing={6}
      subtitle="AI PHARMACY INTELLIGENCE · RX + ACADEMY"
      buttonLabel="Enter Therapion"
      footer="Prototype · built for the Therapion team"
      chips={CHIPS}
      showSignins
      {...props}
    />
  );
}
