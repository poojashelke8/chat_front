import React, { useState } from 'react'
import Chat_People from './Chat_People'
import Chat_screen from './Chat_screen'

const Chat_main = () => {
  const [selectedUser, setSelectedUser] = useState(null)

  return (
    <div className="container-fluid p-0">
      <div className="d-flex vh-100 vw-100">
        <div className="border-end" style={{ width: "20%" }}>
          <Chat_People onUserSelect={setSelectedUser} />
        </div>

        <div className="flex-grow-1">
          <Chat_screen receiverId={selectedUser?.id} />
        </div>
      </div>
    </div>
  )
}

export default Chat_main