import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: "#4F46E5",
};

export const metadata: Metadata = {
  title: "SMART RT - Citizen Management System",
  description: "Sistem Manajemen Warga RT yang Modern dan Terintegrasi",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SMART RT",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var EXTS = ['bis_skin_checked', 'bis_register'];
                function cleanNode(node) {
                  if (!node || node.nodeType !== 1) return;
                  for (var i = 0; i < EXTS.length; i++) {
                    if (node.hasAttribute && node.hasAttribute(EXTS[i])) {
                      node.removeAttribute(EXTS[i]);
                    }
                  }
                }
                function cleanTree(root) {
                  if (!root || !root.querySelectorAll) return;
                  for (var i = 0; i < EXTS.length; i++) {
                    var els = root.querySelectorAll('[' + EXTS[i] + ']');
                    for (var j = 0; j < els.length; j++) {
                      els[j].removeAttribute(EXTS[i]);
                    }
                  }
                }
                cleanTree(document);
                if (typeof MutationObserver !== 'undefined') {
                  var obs = new MutationObserver(function(mutations) {
                    for (var i = 0; i < mutations.length; i++) {
                      var m = mutations[i];
                      if (m.type === 'attributes') {
                        cleanNode(m.target);
                      } else if (m.type === 'childList' && m.addedNodes) {
                        for (var k = 0; k < m.addedNodes.length; k++) {
                          cleanNode(m.addedNodes[k]);
                          cleanTree(m.addedNodes[k]);
                        }
                      }
                    }
                  });
                  obs.observe(document.documentElement, {
                    attributes: true,
                    attributeFilter: EXTS,
                    childList: true,
                    subtree: true
                  });
                  window.addEventListener('load', function() {
                    setTimeout(function() { obs.disconnect(); }, 5000);
                  });
                }
                var origError = console.error;
                console.error = function() {
                  for (var i = 0; i < arguments.length; i++) {
                    var a = arguments[i];
                    var msg = typeof a === 'string' ? a : (a && a.message ? String(a.message) : '');
                    if (msg.indexOf('hydrated') !== -1 || msg.indexOf('Hydration') !== -1 || msg.indexOf('hydration') !== -1 || msg.indexOf('bis_skin_checked') !== -1) {
                      return;
                    }
                  }
                  return origError.apply(console, arguments);
                };
              })();
            `,
          }}
        />
      </head>
      <body className={plusJakartaSans.className} suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
