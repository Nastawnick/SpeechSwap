function getCookie(name) {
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

class Message{
    constructor(){
        this.chat = document.getElementById('chat')
        this.container = document.createElement('div')
        this.msg_block = document.createElement('div')
        this.msg_block.className = `msg-block`
        this.text = document.createElement('span')
    }

    setClass(sender){
        this.container.className = `message ${sender}`;
        return this
    }

    setText(msg_text){
        this.text.className = `text`
        this.text.textContent = msg_text
        this.msg_block.prepend(this.text)
        return this
    }

    createDetailsBlock(header, content){
        const summary = document.createElement('summary')
        const summary_text = document.createElement('p')
        summary_text.textContent = content
        summary.textContent = header
        const details = document.createElement('details')
        details.appendChild(summary)
        details.appendChild(summary_text)
        this.msg_block.appendChild(details)
        return this
    }

    serverResponse(response){
        const headers = {
        'question_on_russian':'Перевод на русский',
        'answer_on_russian':'Вариант ответа',
        'answer_on_english':'Вариант ответа (на английском)',
        }
        for (let key in response){
            if (headers.hasOwnProperty(key)){
                this.createDetailsBlock(headers[key], response[key])
            }
        }
        console.log('response')
        console.log(response)
        this.isCorrect(response)
        this.feedback(response)
        return this
    }

    feedback(response){
        this.createDetailsBlock('Обратная связь', `${response['feedback']}\n${response['explanation']}`)
    }

    isCorrect(response){
        const user_msg_block = document.querySelector('.bot-2:last-of-type')
        const user_msg = user_msg_block.querySelector('.msg-block')

        if (response.is_correct === true){
            console.log('TRUE')
            user_msg.style.background-color = '#14730d'
        }
        else{
            console.log('FALSE')
            user_msg.style.background-color = '#c72d1b'
        }
    }

    render(){
        this.container.appendChild(this.msg_block)
        this.chat.appendChild(this.container)
    }
}

inputField = document.getElementById('chat-input');
button = document.getElementById('enter-btn');

function handleInput(){
    inputField = document.getElementById('chat-input');
    const text = inputField.value;
    if (inputField.value.trim()!==''){
        const message = new Message()
        message.setClass('bot-2').setText(text).render()
        inputField.value = '';

        fetch('/dialog/message',{
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify(
                {message: text}
            )
        })
        .then(response => {
            const data = response.json()
            return data;
        })
        .then(data => {
            const message = new Message()
            const text = data['response']['question_on_english']
            message.setClass('bot-1').setText(text).serverResponse(data['response']).render()
        })
        inputField.focus()
    }
    else{
        console.log('Пустой ввод')
    }
}

button.addEventListener('click', function(event){
    handleInput()
})

inputField.addEventListener('keydown', function(event){
    if (event.key=='Enter'){
        event.preventDefault();
        handleInput()
    }

})