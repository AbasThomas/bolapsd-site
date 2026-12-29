import { createContext, useContext } from 'react'

export type Ui = {
  openMenu: () => void
  openBag: () => void
  quickLook: (slug: string) => void
  /** Wraps the product in tape and pulls it to the bag. */
  seal: (from: Element | null, slug: string) => void
}
export const UiContext = createContext<Ui>({ openMenu() {}, openBag() {}, quickLook() {}, seal() {} })
export const useUi = () => useContext(UiContext)
