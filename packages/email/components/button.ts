import { escapeHtml, safeEmailUrl } from './sanitize';

export const Button = ({ children, href }: { children: string; href: string }): string => {
  return `
    <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 24px auto;">
      <tr>
        <td>
          <a href="${safeEmailUrl(href)}" style="
            display: inline-block;
            background-color: #dc2b92;
            color: white;
            text-decoration: none;
            padding: 12px 24px;
            border-radius: 9999px;
            font-weight: 500;
            font-size: 16px;
            text-align: center;
          ">${escapeHtml(children)}</a>
        </td>
      </tr>
    </table>
  `;
};
