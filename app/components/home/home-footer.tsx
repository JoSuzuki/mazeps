import { InstagramIcon, SpotifyIcon, YouTubeIcon } from './home-icons'

const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/mazeps.br/',
    icon: <InstagramIcon className="h-6 w-6" />,
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@Mazeps-g5s',
    icon: <YouTubeIcon className="h-6 w-6" />,
  },
  {
    label: 'Spotify',
    href: 'https://open.spotify.com/show/4F5XP0krLmZIWJWxO2hftL',
    icon: <SpotifyIcon className="h-6 w-6" />,
  },
]

export default function HomeFooter() {
  return (
    <div className="border-on-background/20 flex flex-col items-center gap-5 border-t pt-10 pb-4 text-center">
      <p className="font-brand text-3xl tracking-wide">Mazeps</p>
      <ul className="flex items-center gap-4">
        {SOCIAL_LINKS.map((social) => (
          <li key={social.label}>
            <a
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Mazeps no ${social.label} (abre numa nova aba)`}
              title={social.label}
              className="bg-primary text-on-primary flex h-12 w-12 items-center justify-center rounded-full shadow-md transition-transform hover:-translate-y-1 hover:scale-105"
            >
              {social.icon}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-on-background/80 text-sm font-medium">
        Mazeps® - Seu Labirinto Lúdico - 2026
      </p>
    </div>
  )
}
