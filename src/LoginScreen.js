import React from 'react';
import CredentialsForm from './CredentialsForm';

const illustration = require('../assets/Loginscreenillustration.png');

export default function LoginScreen({ navigation }) {
  return (
    <CredentialsForm
      illustration={illustration}
      onSwitchScreen={() => navigation.navigate('Register')}
      onResetPassword={phone => navigation.navigate('ResetPassword', { phone })}
    />
  );
}
