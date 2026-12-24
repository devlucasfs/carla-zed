(function body: (_ "{" (_)* @function.inside "}")) @function.around
(extension body: (_ "{" (_)* @class.inside "}")) @class.around
(namespace body: (_ "{" (_)* @class.inside "}")) @class.around
(comment)+ @comment.around
