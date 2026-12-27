import bcrypt from 'bcrypt'
import { useState } from 'react'
import { data, Form, redirect, useFetcher } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import LinkButton from '~/components/link-button/link-button.component'
import TextInput from '~/components/text-input/text-input.component'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import { getAvatarUrl } from '~/lib/avatar'
import { isUploadedAvatar } from '~/lib/avatar-upload.server'
import { cookieUserFields, setSession } from '~/services/session'

export async function loader({ context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')

  const user = await context.prisma.user.findUnique({
    where: { id: context.currentUser.id },
    select: {
      id: true,
      name: true,
      nickname: true,
      email: true,
      password: true,
      instagram: true,
      avatarUrl: true,
      ludopediaUrl: true,
      birthday: true,
      favoriteGame: true,
      favoriteEvent: true,
      isSupporter: true,
    },
  })
  if (!user) return redirect('/login')

  const hasPassword = Boolean(user.password)
  const { password: _, ...userWithoutPassword } = user

  return {
    currentUser: userWithoutPassword,
    avatarDisplayUrl: getAvatarUrl(user.avatarUrl, user.email),
    hasUploadedPhoto: isUploadedAvatar(user.avatarUrl),
    hasCustomPhoto: Boolean(user.avatarUrl?.trim()),
    hasPassword,
  }
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const {
    currentUser,
    hasPassword,
    avatarDisplayUrl,
    hasUploadedPhoto,
    hasCustomPhoto,
  } = loaderData
  const [avatarError, setAvatarError] = useState(false)
  const photoFetcher = useFetcher<{ ok?: true }>()
  const removingPhoto = photoFetcher.state !== 'idle'
  const removePhoto = () => {
    if (!window.confirm('Remover a sua foto de perfil?')) return
    void photoFetcher.submit(
      { intent: 'remove' },
      { method: 'post', action: `/users/${currentUser.id}/foto` },
    )
  }

  return (
    <>
      <BackButtonPortal to="/profile" />
      <Center>
        <div className="mx-auto max-w-4xl px-6 py-10">
          <header className="mb-10">
            <h1 className="font-brand text-3xl tracking-wide">Editar perfil</h1>
            <p className="text-foreground/70 mt-2">
              Atualize suas informações pessoais.
            </p>
          </header>

          <Form method="post" className="space-y-8">
            {actionData?.error && (
              <div className="border-error/30 bg-error/10 text-error rounded-lg border px-4 py-3 text-sm">
                {actionData.error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {/* Dados */}
              <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
                <div className="flex items-center gap-4 pb-5">
                  {avatarError ? (
                    <div className="border-foreground/20 bg-foreground/5 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 text-xl font-semibold">
                      {getInitials(currentUser.name)}
                    </div>
                  ) : (
                    <img
                      src={avatarDisplayUrl}
                      alt={`Avatar de ${currentUser.name}`}
                      className="border-foreground/20 h-16 w-16 shrink-0 rounded-full border-2 object-cover"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                    />
                  )}
                  <div>
                    <p className="font-medium">
                      <SupporterNameDisplay
                        name={currentUser.name}
                        isSupporter={currentUser.isSupporter}
                        nameClassName="font-medium"
                      />
                    </p>
                    <p className="text-foreground/50 text-sm">
                      <SupporterNameDisplay
                        name={`@${currentUser.nickname}`}
                        isSupporter={currentUser.isSupporter}
                        nameClassName="text-sm text-foreground/50"
                      />
                    </p>
                  </div>
                </div>
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  Dados
                </h2>
                <div className="space-y-5">
                  <TextInput
                    id="name"
                    name="name"
                    label="Nome"
                    type="text"
                    required={true}
                    defaultValue={currentUser.name}
                  />
                  <TextInput
                    id="email"
                    name="email"
                    label="Email"
                    type="email"
                    required={true}
                    defaultValue={currentUser.email}
                  />
                  <TextInput
                    id="nickname"
                    name="nickname"
                    label="Apelido"
                    type="text"
                    required={true}
                    defaultValue={currentUser.nickname}
                  />
                  {hasUploadedPhoto ? (
                    // Foto enviada pelo Admin+: sem campo de link (o caminho
                    // interno não é um endereço completo); dá para remover.
                    <div className="space-y-2">
                      <p className="text-sm font-semibold">Foto de perfil</p>
                      <p className="text-foreground/60 text-sm">
                        A sua foto foi colocada pela equipe do Mazeps. Se não
                        quiser, é só remover; depois você pode usar um link ou o
                        Gravatar.
                      </p>
                    </div>
                  ) : (
                    <>
                      <TextInput
                        id="avatarUrl"
                        name="avatarUrl"
                        label="Foto de perfil (URL)"
                        type="url"
                        required={false}
                        defaultValue={currentUser.avatarUrl ?? ''}
                        placeholder="https://exemplo.com/sua-foto.jpg"
                      />
                      <p className="text-foreground/50 text-sm">
                        Cole o link <strong>direto</strong> da imagem (ex: Imgur
                        use i.imgur.com/xxx.jpg). Deixe em branco para Gravatar.
                      </p>
                    </>
                  )}
                  {hasCustomPhoto && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      disabled={removingPhoto}
                      className="text-error text-sm font-semibold underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      {removingPhoto ? 'Removendo…' : 'Remover minha foto'}
                    </button>
                  )}
                  <TextInput
                    id="instagram"
                    name="instagram"
                    label="Instagram"
                    type="text"
                    required={false}
                    defaultValue={currentUser.instagram ?? ''}
                    placeholder="@usuario"
                  />
                  <TextInput
                    id="ludopediaUrl"
                    name="ludopediaUrl"
                    label="Perfil Ludopedia"
                    type="url"
                    required={false}
                    defaultValue={currentUser.ludopediaUrl ?? ''}
                    placeholder="https://ludopedia.com.br/usuario/seu-perfil"
                  />
                  <TextInput
                    id="birthday"
                    name="birthday"
                    label="Data de aniversário"
                    type="date"
                    required={false}
                    defaultValue={
                      currentUser.birthday
                        ? new Date(currentUser.birthday)
                            .toISOString()
                            .slice(0, 10)
                        : ''
                    }
                  />
                  <TextInput
                    id="favoriteGame"
                    name="favoriteGame"
                    label="Jogo favorito"
                    type="text"
                    required={false}
                    defaultValue={currentUser.favoriteGame ?? ''}
                  />
                  <div>
                    <label className="block" htmlFor="favoriteEvent">
                      Evento favorito
                    </label>
                    <select
                      id="favoriteEvent"
                      name="favoriteEvent"
                      className="w-full rounded-md border-1 p-1"
                      defaultValue={currentUser.favoriteEvent ?? ''}
                    >
                      <option value="">Nenhum</option>
                      <option value="CMBG">CMBG</option>
                      <option value="QUIZ NIGHT">QUIZ NIGHT</option>
                      <option value="LENDA MAZEPS">LENDA MAZEPS</option>
                      <option value="ENIGMA FEST">ENIGMA FEST</option>
                      <option value="CMBG TACTICS">CMBG TACTICS</option>
                      <option value="CMBG PARTY">CMBG PARTY</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Senha */}
              <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  {hasPassword ? 'Alterar senha' : 'Definir senha'}
                </h2>
                <p className="text-foreground/60 mb-4 text-sm">
                  {hasPassword
                    ? 'Deixe em branco para manter a senha atual.'
                    : 'Defina uma senha para fazer login com email e senha.'}
                </p>
                <div className="space-y-5">
                  {hasPassword && (
                    <TextInput
                      id="currentPassword"
                      name="currentPassword"
                      label="Senha atual"
                      type="password"
                      required={false}
                      autoComplete="current-password"
                    />
                  )}
                  <TextInput
                    id="newPassword"
                    name="newPassword"
                    label={hasPassword ? 'Nova senha' : 'Senha'}
                    type="password"
                    required={false}
                    autoComplete="new-password"
                  />
                  <TextInput
                    id="confirmPassword"
                    name="confirmPassword"
                    label="Confirmar senha"
                    type="password"
                    required={false}
                    autoComplete="new-password"
                  />
                </div>
              </section>
            </div>

            {/* Ações */}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <LinkButton
                to="/profile"
                styleType="secondary"
                className="order-2 sm:order-1"
                viewTransition
              >
                Cancelar
              </LinkButton>
              <Button type="submit" className="order-1 sm:order-2">
                Salvar alterações
              </Button>
            </div>
          </Form>
        </div>
      </Center>
    </>
  )
}

export async function action({ context, request }: Route.ActionArgs) {
  if (!context.currentUser) {
    return data({
      error: 'É necessário estar logado para atualizar seus dados',
    })
  }

  const formData = await request.formData()
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const nickname = formData.get('nickname') as string
  const instagram = (formData.get('instagram') as string)?.trim() || null
  // Sem o campo (foto enviada pelo Admin+), a foto atual fica como está.
  const keepAvatar = !formData.has('avatarUrl')
  const avatarUrl = (formData.get('avatarUrl') as string)?.trim() || null
  const ludopediaUrl = (formData.get('ludopediaUrl') as string)?.trim() || null
  const birthdayStr = (formData.get('birthday') as string)?.trim() || null
  const favoriteGame = (formData.get('favoriteGame') as string)?.trim() || null
  const favoriteEvent =
    (formData.get('favoriteEvent') as string)?.trim() || null
  const currentPassword = (formData.get('currentPassword') as string) || ''
  const newPassword = (formData.get('newPassword') as string) || ''
  const confirmPassword = (formData.get('confirmPassword') as string) || ''

  const birthday = birthdayStr ? new Date(birthdayStr) : null

  const updateData = {
    name,
    email,
    nickname,
    instagram,
    avatarUrl,
    ludopediaUrl,
    birthday,
    favoriteGame,
    favoriteEvent,
  } as {
    name: string
    email: string
    nickname: string
    instagram: string | null
    avatarUrl: string | null
    ludopediaUrl: string | null
    birthday: Date | null
    favoriteGame: string | null
    favoriteEvent: string | null
    password?: string
  }

  if (newPassword || confirmPassword) {
    if (newPassword !== confirmPassword) {
      return data({ error: 'As senhas não coincidem.' })
    }
    if (newPassword.length < 6) {
      return data({ error: 'A senha deve ter pelo menos 6 caracteres.' })
    }

    const userWithPassword = await context.prisma.user.findUnique({
      where: { id: context.currentUser.id },
      select: { password: true },
    })
    const hasPassword = Boolean(userWithPassword?.password)

    if (hasPassword) {
      if (!currentPassword) {
        return data({ error: 'Informe a senha atual para alterar.' })
      }
      const match = await bcrypt.compare(
        currentPassword,
        userWithPassword!.password || '',
      )
      if (!match) {
        return data({ error: 'Senha atual incorreta.' })
      }
    }

    updateData.password = await bcrypt.hash(newPassword, 10)
  }

  if (keepAvatar) {
    delete (updateData as { avatarUrl?: string | null }).avatarUrl
  }

  const currentUser = await context.prisma.user.update({
    where: { id: context.currentUser.id },
    data: updateData,
    select: cookieUserFields,
  })

  return redirect('/profile', {
    headers: {
      'Set-Cookie': await setSession(request, currentUser),
    },
  })
}
