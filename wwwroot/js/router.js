// Простой hash-роутер с парсингом query-параметров
class Router {
    constructor() {
        this.routes = {};
        this.onChange = this.onChange.bind(this);
        window.addEventListener('hashchange', this.onChange);
    }

    register(path, handler) {
        this.routes[path] = handler;
    }

    navigate(path, params = {}, replace = false) {
        const qs = this.toQuery(params);
        const hash = `#/${path}${qs ? '?' + qs : ''}`;
        if (replace) location.replace(hash);
        else location.hash = hash;
    }

    start() {
        this.onChange();
    }

    onChange() {
        const { route, params } = this.parse(location.hash);
        const handler = this.routes[route] || this.routes['news'];
        if (handler) handler(params);
    }

    toQuery(params) {
        const sp = new URLSearchParams();
        Object.entries(params || {}).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).length) sp.set(k, v);
        });
        return sp.toString();
    }

    parse(hash) {
        const clean = (hash || '').replace(/^#\/?/, '');
        const [routeRaw, qs = ''] = clean.split('?');
        const route = routeRaw && routeRaw.length ? routeRaw : 'news';
        const sp = new URLSearchParams(qs);
        const params = {};
        for (const [k, v] of sp.entries()) params[k] = v;
        return { route, params };
    }
}

window.router = new Router();
