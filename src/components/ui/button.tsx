import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary),black_10%)] active:bg-[color-mix(in_srgb,var(--primary),black_20%)]',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-border active:bg-border',
        ghost: 'font-medium hover:bg-muted active:bg-muted aria-expanded:bg-muted',
        link: 'font-medium text-muted-foreground hover:text-foreground active:text-foreground',
      },
      size: {
        default: 'h-button px-5 text-base dense:px-4',
        sm: 'h-control px-4 text-sm dense:px-3',
        icon: 'size-control text-[22px] dense:text-[18px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
