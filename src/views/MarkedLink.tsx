import type { PartialAnchorHTMLAttributes } from 'preact'
import { markedNavigation, routeHref, type Route } from '../router.ts'

type Props = {
  route: Route
} & Omit<PartialAnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick' | 'role'>

export function MarkedLink({ route, children, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={routeHref(route)}
      onClick={(e) => {
        e.preventDefault()
        markedNavigation(route)
      }}
    >
      {children}
    </a>
  )
}
