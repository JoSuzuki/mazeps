import { UI_INPUT } from '~/components/ui/ui-styles'

interface TextInputProps {
  id: string
  name: string
  label: string
  type: React.HTMLInputTypeAttribute
  required: boolean
  defaultValue?: string | null
  placeholder?: string
  autoComplete?: 'current-password' | 'new-password'
  inputClassName?: string
}

const TextInput = ({
  id,
  label,
  name,
  type,
  required,
  autoComplete,
  defaultValue,
  placeholder,
  inputClassName,
}: TextInputProps): React.ReactElement => {
  return (
    <>
      <label className="mb-1 block text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        className={`${UI_INPUT} ${inputClassName ?? ''}`}
        id={id}
        type={type}
        name={name}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue ?? undefined}
        placeholder={placeholder}
      />
    </>
  )
}

export default TextInput
