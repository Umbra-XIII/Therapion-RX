import LoginScreen from './LoginScreen.jsx';
import { ACADEMY_ROLES } from '../data/roles.js';
import { g } from '../theme.js';

export default function AcademyLogin(props) {
  return (
    <LoginScreen
      app="academy"
      roles={ACADEMY_ROLES}
      accent={g.cyan}
      glowTint="rgba(39,224,255,.13)"
      wordmark="AI ACADEMY"
      wordmarkSize={34}
      wordmarkSpacing={5}
      subtitle="CASES + EXAMS + ENCYCLOPEDIA"
      buttonLabel="Enter Academy"
      footer="Prototype - Therapion AI Academy"
      placeholder="password"
      {...props}
    />
  );
}
