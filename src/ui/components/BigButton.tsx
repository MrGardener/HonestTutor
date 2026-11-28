import type { ComponentChildren, JSX } from 'preact';

type Props = Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon'> & {
  icon?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  big?: boolean;
  block?: boolean;
  children: ComponentChildren;
};

export function BigButton({ icon, variant = 'secondary', big, block, children, class: cls, ...rest }: Props) {
  const classes = ['btn', `btn-${variant}`, big && 'btn-big', block && 'btn-block', cls].filter(Boolean).join(' ');
  return (
    <button type="button" class={classes} {...rest}>
      {icon && (
        <span class="icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </button>
  );
}
