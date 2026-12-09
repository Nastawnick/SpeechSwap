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
}

export class Page{
    constructor(sever_text, user_text, server_annotation='', status=''){
        this.sever_text = sever_text
        this.user_text = user_text
        this.annotation = server_annotation
        this.status = status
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
        this.annotation //?
        console.log('НАБОР: ', this.pageSet)
    }

    setLoading(isLoading){
        this.check_btn.disabled = isLoading
        this.check_btn.classList.toggle('is-loading', isLoading)
        this.check_btn.setAttribute('aria-busy', isLoading)
        this.check_button_label.textContent = isLoading ? 'Ожидаем ответ...' : this.default_check_button_label
    }

    #addPage(server_text, status){
        console.log('ТЕКСТ ОТ ПОЛЬЗОВАТЕЛЯ: ', this.textarea.value)
        const currentPage = this.pageSet[this.position] 
        currentPage.user_text = this.textarea.value
        currentPage.status = status
        this.pageSet.push(new Page(server_text, ''))
    }

    success(response){
        const new_task_txt = response['task_on_russian']
        this.#addPage(new_task_txt, 'success')
        this.check_btn.classList.add('success')

        console.log('НОВЫЙ НАБОР: ', new_task_txt, this.pageSet)
    }

    fail(response){
        const new_task_txt = response['task_on_russian']
        this.#addPage(new_task_txt, 'fail')
        this.check_btn.classList.add('fail')

        console.log('НОВЫЙ НАБОР: ', new_task_txt, this.pageSet)
    }

    restart(response){
        const new_task_txt = response['task_on_russian']
        const restarted_page = new Page(new_task_txt, '')
        this.pageSet[this.position] = restarted_page
        this.render()
    }

    render(){
        const page = this.pageSet[this.position]
        this.check_btn.classList.remove('success', 'fail');
        this.task.textContent = page.sever_text
        this.textarea.value = page.user_text 
        this.annotation = page.annotation //?
        this.check_btn.classList.add(page.status)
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

    next_page(){
        this.chat.next_page()
    }

    prev_page(){
        this.chat.prev_page()
    }
} 