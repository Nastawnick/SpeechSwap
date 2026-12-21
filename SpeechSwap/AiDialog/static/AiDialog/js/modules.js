export function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

export class UserMessage{
    constructor(text, time=Date.now()){
        this.text = text
        this.time = time
    }
}

export class ChatAPI{
    constructor(base_url = ''){
        this.base_url = base_url
    }

    async send(user_message) {
        const text = user_message.text
        const time = user_message.time
        console.log('Отправленный текст: ', text)
        const response = await fetch(this.base_url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            credentials: 'include',
            body: JSON.stringify(
                {message: text}
            )
        })

        if (!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }

        const json_response = await response.json()
        ///
        // const task_on_russian = json_response['response']['task_on_russian'] 
        ///
        console.log('Ответ от сервера "json_response": ', json_response)
        // console.log('Ответ от сервера "task_on_russian": ', task_on_russian)

        return json_response
    }

    async addTaskSet(){
        const response = await fetch('/add_task_set/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            credentials: 'include',
            body: JSON.stringify({})
        })

        if (!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }

        const json_response = await response.json()
        return json_response
    }
    async loadTaskSet(firstMessage, newSession=false){
        const response = await fetch('/load_task_set/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            credentials: 'include',
            body: JSON.stringify(
                {message: firstMessage, new_session: newSession}
            )
        })

        if (!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }

        const json_response = await response.json()
        return json_response
    }

    async checkAnswer(user_message, server_text_id) {
        const response = await fetch('/message/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            credentials: 'include',
            body: JSON.stringify(
                {
                    message: user_message,
                    id: server_text_id
                }
            )
        })

        if (!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }

        const json_response = await response.json()
        console.log('Ответ от сервера "json_response": ', json_response)
        return json_response
    }
}

export class Page{
    constructor(sever_text, user_text, server_annotation='', status='', server_text_id=null){
        this.sever_text = sever_text
        this.user_text = user_text
        this.annotation = server_annotation
        this.status = status
        this.server_text_id = server_text_id
    }
}

export class ChatRender{
    constructor(check_btn, textarea, task, position){
        this.check_btn = check_btn
        this.check_button_label = check_btn.querySelector('span')
        this.default_check_button_label = this.check_button_label.textContent
        this.textarea = textarea
        this.task = task
        this.pageSet = [new Page(this.task.textContent,'')]
        this.position = position
        this.answeredPages = new Set()
        this.pendingPages = new Set()
        this.annotation //?
        console.log('НАБОР: ', this.pageSet)
    }

    setLoading(isLoading){
        this.check_btn.disabled = isLoading
        this.check_btn.classList.toggle('is-loading', isLoading)
        this.check_btn.setAttribute('aria-busy', isLoading)
        if (isLoading){
            this.check_button_label.textContent = 'Ожидаем ответ...'
        }
        else{
            this.render()
        }
    }

    #addPage(server_text, status){
        console.log('ТЕКСТ ОТ ПОЛЬЗОВАТЕЛЯ: ', this.textarea.value)
        const currentPage = this.pageSet[this.position] 
        currentPage.user_text = this.textarea.value
        currentPage.status = status
        this.pageSet.push(new Page(server_text, ''))
    }

    success(response, pageIndex = this.position){
        const page = this.pageSet[pageIndex]
        page.status = 'success'
        page.annotation = response.feedback
        this.answeredPages.add(pageIndex)
        this.updatePageIndicator()
        if (this.position === pageIndex){
            this.render()
        }
    }

    fail(response, pageIndex = this.position){
        const page = this.pageSet[pageIndex]
        page.status = 'fail'
        page.annotation = response.feedback
        this.answeredPages.add(pageIndex)
        this.updatePageIndicator()
        if (this.position === pageIndex){
            this.render()
        }
    }

    restart(response, pageIndex = this.position){
        const new_task_txt = response['task_on_russian']
        const restarted_page = new Page(new_task_txt, '')
        this.pageSet[pageIndex] = restarted_page
        this.answeredPages.delete(pageIndex)
        this.updatePageIndicator()
        if (this.position === pageIndex){
            this.render()
        }
    }

    isPagePending(pageIndex){
        return this.pendingPages.has(pageIndex)
    }

    setPageLoading(pageIndex, isLoading){
        if (isLoading){
            this.pendingPages.add(pageIndex)
        }
        else{
            this.pendingPages.delete(pageIndex)
        }
        if (this.position === pageIndex){
            this.render()
        }
    }

    appendPages(response){
        for (const task of response['task_set']){
            const page = new Page(task.message_text, '')
            page.server_text_id = task.id
            this.pageSet.push(page)
        }

        this.#buildPageIndicator()
        this.updatePageIndicator()
    }

    loadPages(response){
        this.pageSet = []

        for (const task of response['task_set']){
            const page = new Page(task.message_text, task.user_text || '')
            page.server_text_id = task.id
            if (task.user_text){
                page.status = task.is_correct ? 'success' : 'fail'
                page.annotation = task.feedback || ''
            }
            this.pageSet.push(page)
        }

        this.position = 0
        this.answeredPages = new Set(
            this.pageSet
                .map((page, index) => page.status ? index : null)
                .filter(index => index !== null)
        )
        this.pendingPages = new Set()

        this.#buildPageIndicator()
        this.updatePageIndicator()

        if (this.pageSet.length > 0){
            this.render()
        }

        this.task.parentElement.classList.remove('is-loading')
    }

    #buildPageIndicator(){
        const indicator = document.getElementById('page-indicator')
        if (!indicator){
            return
        }

        indicator.innerHTML = ''
        indicator.hidden = false

        const reloadDot = document.createElement('button')
        reloadDot.type = 'button'
        reloadDot.className = 'page-dot page-dot-reload'
        reloadDot.setAttribute('aria-label', `Обновить сессию с заданиями`)
        reloadDot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><path d="M21 3v6h-6"></path></svg>'
        reloadDot.addEventListener('click', async () => {
            if (reloadDot.disabled){
                return
            }
            reloadDot.disabled = true
            reloadDot.classList.add('is-loading')
            try{
                const api = new ChatAPI()
                const response = await api.loadTaskSet('', true)
                this.loadPages(response)
            }
            catch(error){
                console.error('Ошибка обновления сессии с заданиями: ', error)
            }
            finally{
                reloadDot.disabled = false
                reloadDot.classList.remove('is-loading')
            }
        })

        // Все кнопки в одном контейнере: перезагрузка первой, добавление последней.
        // Переключение страниц работает только по обычным .page-dot.
        indicator.appendChild(reloadDot)

        this.pageSet.forEach((_, index) => {
            const dot = document.createElement('button')
            dot.type = 'button'
            dot.className = 'page-dot'
            dot.setAttribute('aria-label', `Страница ${index + 1}`)
            dot.addEventListener('click', () => {
                if (index === this.position){
                    return
                }
                this.pageSet[this.position].user_text = this.textarea.value
                this.position = index
                this.render()
            })
            indicator.appendChild(dot)
        })

        const addDot = document.createElement('button')
        addDot.type = 'button'
        addDot.className = 'page-dot page-dot-add'
        addDot.setAttribute('aria-label', `Загрузить новые задания`)
        addDot.textContent = '+'
        addDot.addEventListener('click', async () => {
            if (addDot.disabled){
                return
            }
            addDot.disabled = true
            addDot.classList.add('is-loading')
            try{
                const api = new ChatAPI()
                const response = await api.addTaskSet()
                this.appendPages(response)
            }
            catch(error){
                console.error('Ошибка загрузки новых заданий: ', error)
            }
            finally{
                addDot.disabled = false
                addDot.classList.remove('is-loading')
            }
        })
        indicator.appendChild(addDot)
    }

    updatePageIndicator(){
        const indicator = document.getElementById('page-indicator')
        if (!indicator){
            return
        }

        const dots = indicator.querySelectorAll('.page-dot:not(.page-dot-add):not(.page-dot-reload)')
        dots.forEach((dot, index) => {
            dot.classList.toggle('is-active', index === this.position)
            dot.classList.toggle('is-answered', this.answeredPages.has(index))
        })
    }

    render(){
        const page = this.pageSet[this.position]
        this.check_btn.classList.remove('success', 'fail', 'is-loading');
        this.task.textContent = page.sever_text
        this.textarea.value = page.user_text 
        this.annotation = page.annotation //?
        if (page.status){
            this.check_btn.classList.add(page.status)
        }

        const isPending = this.pendingPages.has(this.position)
        const isAnswered = this.answeredPages.has(this.position)

        if (isPending){
            this.check_btn.disabled = true
            this.check_btn.classList.add('is-loading')
            this.check_btn.setAttribute('aria-busy', 'true')
            this.check_button_label.textContent = 'Ожидаем ответ...'
        }
        else{
            this.check_btn.disabled = false
            this.check_btn.classList.remove('is-loading')
            this.check_btn.setAttribute('aria-busy', 'false')
            this.check_button_label.textContent = this.default_check_button_label
        }

        this.updatePageIndicator()
        if (typeof this.onPageRender === 'function'){
            this.onPageRender()
        }
    }

    next_page(){
        console.log('Текущая страница: ', this.position)
        console.log('Текущий вопрос: ', this.task)
        console.log('НАБОР: ', this.pageSet)
        if (this.position + 1 < this.pageSet.length){
            this.position += 1
            this.render()
        }
        else{
            throw new Error(`Всего страниц: ${this.pageSet.length}, текущая позиция: ${this.position}`);
        }

    }

    prev_page(){
        console.log('Текущая страница: ', this.position)
        console.log('Текущий вопрос: ', this.task)
        console.log('НАБОР: ', this.pageSet)
        if (this.position > 0){
            this.position -= 1
            this.render()
        }
        else{
            throw new Error(`Всего страниц: ${this.pageSet.length}, текущая позиция: ${this.position}`);
        }
    }

    loading_style(){
        const requestContainer = this.chat.task.parentElement;

        if (requestContainer.classList.contains('is-loading')) {
            this.chat.task.textContent = response.task_on_russian;
            requestContainer.classList.remove('is-loading');
        }
    }
}

export class ChatManager{
    #history = []
    #isSending = false

    constructor(api, chat){
        this.api = api
        this.chat = chat
    }

    get_history(){
        return [...this.#history] //?
    }

    async send(user_message){
        if (this.#isSending){
            return false
        }

        this.#isSending = true
        this.chat.setLoading(true)

        try{
            this.#history.push(user_message)
            const server_response = await this.api.send(user_message)
            this.#history.push(server_response)

            const response = server_response.response
            if (!response || typeof response !== 'object'){
                throw new Error('Сервер вернул ответ в неожиданном формате')
            }

            const requestContainer = this.chat.task.parentElement;

            if (requestContainer.classList.contains('is-loading')) {
                this.chat.task.textContent = response.task_on_russian;
                requestContainer.classList.remove('is-loading');
            }

            if (response.is_correct === true){
                this.chat.success(response)
            }
            else if (response.is_correct === false){
                this.chat.fail(response)
            }
            else if (response.is_correct === null){
                this.chat.restart(response)
            }
            else{
                throw new Error('В ответе сервера отсутствует результат проверки')
            }

            return true
        }
        finally{
            this.#isSending = false
            this.chat.setLoading(false)
        }
    }

    async loadTaskSet(firstMessage){
        const taskSet = await this.api.loadTaskSet(firstMessage)
        if (!taskSet || !Array.isArray(taskSet.task_set)){
            throw new Error('Сервер вернул список заданий в неожиданном формате')
        }

        return this.chat.loadPages(taskSet)
    }

    async checkAnswer(user_message, server_text_id, pageIndex = this.chat.position){
        if (this.chat.isPagePending(pageIndex)){
            return false
        }

        this.chat.setPageLoading(pageIndex, true)

        try{
            const server_response = await this.api.checkAnswer(user_message, server_text_id)
            this.#history.push(server_response)

            if (server_response.is_correct){
                this.chat.success(server_response, pageIndex)
            }
            else{
                this.chat.fail(server_response, pageIndex)
            }

            return server_response
        }
        finally{
            this.chat.setPageLoading(pageIndex, false)
        }
    }

    next_page(){
        this.chat.next_page()
    }

    prev_page(){
        this.chat.prev_page()
    }
} 