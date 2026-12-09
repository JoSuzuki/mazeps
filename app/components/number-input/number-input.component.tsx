import { UI_INPUT } from '~/components/ui/ui-styles'

interface NumberInputProps {
  id: string
  name: string
  label: string
  required: boolean
  defaultValue?: number | string | null
  step: number
  min: number
}

const NumberInput = ({
  id,
  label,
  name,
  required,
  defaultValue,
  step,
  min,
}: NumberInputProps): React.ReactElement => {
  return (
    <>
      <label className="mb-1 block text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        className={UI_INPUT}
        id={id}
        type="number"
        min={min}
        step={step}
        name={name}
        required={required}
        defaultValue={defaultValue ?? undefined}
      />
    </>
  )
}

export default NumberInput
