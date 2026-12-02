import React from 'react';
import CredentialsForm from './CredentialsForm';

const illustration = require('../assets/Registerscreenillustration.png');

export default function RegisterScreen({ navigation }) {
  return (
    <CredentialsForm
      registration
      illustration={illustration}
      onSwitchScreen={() => navigation.goBack()}
    />
  );
}
