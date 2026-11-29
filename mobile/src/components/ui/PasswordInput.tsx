import React, { forwardRef } from 'react';
import { AppInput, type AppInputProps, type AppInputRef } from './AppInput';

type PasswordInputProps = Omit<AppInputProps, 'isPassword'>;

export const PasswordInput = forwardRef<AppInputRef, PasswordInputProps>(
  function PasswordInput({ leftIcon = 'lock-closed-outline', ...rest }, ref) {
    return (
      <AppInput
        ref={ref}
        leftIcon={leftIcon}
        isPassword
        autoCapitalize="none"
        autoCorrect={false}
        {...rest}
      />
    );
  }
);
