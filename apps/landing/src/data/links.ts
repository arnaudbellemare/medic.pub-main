import { getI18n } from "@/locales/server";

export const getLinks = async () => {
    const t = await getI18n();
    return [
    {
      label: t('header.home'),
      href: '/'
    },
    {
      label: t('header.product'),
      href: '#product'
    },
    {
      label: t('header.features'),
      href: '#features'
    },
    {
      label: t('header.faq'),
      href: '#faq'
    },
    {
      label: t('header.contact'),
      href: '#contact'
    }
  ];
};