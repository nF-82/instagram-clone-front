import { PiApertureBold } from 'react-icons/pi'
import { APP_NAME } from '../config'

// app logo: camera aperture icon in an accent square + app name.
// iconOnly: only the square (used in the narrow side menu)
function Logo({ iconOnly = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-10 place-items-center rounded-field bg-primary text-2xl text-primary-content">
        <PiApertureBold aria-hidden="true" />
      </span>
      {iconOnly ? (
        <span className="sr-only">{APP_NAME}</span>
      ) : (
        <span className="text-2xl font-semibold tracking-tight">{APP_NAME}</span>
      )}
    </div>
  )
}

export default Logo
