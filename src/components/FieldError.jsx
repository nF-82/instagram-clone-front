import { PiWarningCircle } from 'react-icons/pi'

// small red text under an input; renders nothing when there is no message
function FieldError({ message }) {
  if (!message) return null
  return (
    <p className="flex items-center gap-1 text-sm text-error">
      <PiWarningCircle aria-hidden="true" />
      {message}
    </p>
  )
}

export default FieldError
