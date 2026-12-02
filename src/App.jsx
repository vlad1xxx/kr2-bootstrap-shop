import { createPortal } from 'react-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import { FavoritesProvider } from './context/FavoritesContext.jsx';
import { OrdersProvider } from './context/OrdersContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Account from './features/account/Account.jsx';
import CartButton from './features/cart/CartButton.jsx';
import CartDrawer from './features/cart/CartDrawer.jsx';
import { CardAddButton, CardTools } from './features/catalog/CardActions.jsx';
import { CompareBar } from './features/catalog/Compare.jsx';
import Checkout from './features/checkout/Checkout.jsx';
import IntroConfigurator from './features/product/IntroConfigurator.jsx';
import PlanQuiz from './features/quiz/PlanQuiz.jsx';

/* Карта «островков»: в HTML стоит <div data-island="имя" data-...>, React рисует туда компонент.
   Все островки живут в одном дереве React (через порталы) и делят общие контексты. */
const ISLANDS = {
  'cart-button': CartButton,
  'card-add': CardAddButton,
  'card-tools': CardTools,
  'compare-bar': CompareBar,
  'plan-quiz': PlanQuiz,
  'intro-configurator': IntroConfigurator,
  checkout: Checkout,
  account: Account,
};

const propsFrom = (el) => {
  const { island, ...rest } = el.dataset;
  return { ...rest, featured: Boolean(el.closest('.card-featured')) };
};

export default function App({ nodes }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <OrdersProvider>
          <FavoritesProvider>
            <CompareProvider>
              <CartProvider>
                {nodes.map((el, i) => {
                  const Component = ISLANDS[el.dataset.island];
                  return Component ? createPortal(<Component {...propsFrom(el)} />, el, `island-${i}`) : null;
                })}
                <CartDrawer />
              </CartProvider>
            </CompareProvider>
          </FavoritesProvider>
        </OrdersProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
