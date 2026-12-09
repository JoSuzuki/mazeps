import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import Button from '~/components/button/button.component'
import CloseIcon from '~/components/icons/close-icon.component'
import MenuIcon from '~/components/icons/menu-icon.component'
import useOutsideClick from '~/services/use-outside-click'
import useTrapFocus from '~/services/use-trap-focus'

interface MenuNavigationProps {
  className?: string
  children: (closeMenu: () => void) => ReactNode
}

export default function MenuNavigation({
  children,
  className,
}: MenuNavigationProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const openMenu = () => {
    setIsMenuOpen(true)
  }

  const closeMenu = () => {
    setIsMenuOpen(false)
    menuButtonRef.current?.focus()
  }

  useTrapFocus(dialogRef, isMenuOpen)
  useOutsideClick(dialogRef, closeMenu, isMenuOpen)

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  return (
    <>
      <motion.button
        ref={menuButtonRef}
        type="button"
        layoutId="menu-morph"
        aria-label="Menu"
        onClick={openMenu}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30,
        }}
        className={`border-foreground/20 hover:bg-foreground/10 rounded-full border p-2 transition-colors hover:cursor-pointer ${className ?? ''}`}
      >
        <MenuIcon />
      </motion.button>
      <AnimatePresence>
        {isMenuOpen && (
          <motion.dialog
            ref={dialogRef}
            open
            layoutId="menu-morph"
            transition={{
              type: 'spring',
              stiffness: 500,
              damping: 30,
            }}
            exit={{
              opacity: 0,
              filter: 'blur(8px)',
            }}
            className="border-foreground/15 bg-background text-on-background absolute top-3 right-3 left-auto z-[100] flex max-h-[min(75vh,calc(100dvh-5rem))] min-w-60 flex-col gap-0.5 overflow-y-auto rounded-2xl border py-3 shadow-2xl"
          >
            <Button
              styleType="invisible"
              className="sr-only ml-auto w-fit"
              onClick={closeMenu}
            >
              <CloseIcon />
            </Button>
            {children(closeMenu)}
          </motion.dialog>
        )}
      </AnimatePresence>
    </>
  )
}
