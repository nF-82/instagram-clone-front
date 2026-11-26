import { useState } from 'react'

const sizes = {
  sm: 'size-9 text-sm',
  md: 'size-12 text-lg',
  lg: 'size-24 text-4xl sm:size-32 sm:text-5xl',
}

// user photo; if there is no avatar (or the link is broken),
// the first letter of the name is shown instead
function Avatar({ user, size = 'md' }) {
  const [broken, setBroken] = useState(false)

  if (user.avatar && !broken) {
    return (
      <img
        src={user.avatar}
        alt=""
        onError={() => setBroken(true)}
        className={`${sizes[size]} shrink-0 rounded-full bg-base-300 object-cover`}
      />
    )
  }

  return (
    <span
      className={`${sizes[size]} grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-content`}
      aria-hidden="true"
    >
      {user.fullName.charAt(0).toUpperCase()}
    </span>
  )
}

export default Avatar
